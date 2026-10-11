'use client';
/**
 * Cartoon / Ribbon representation.
 *
 * Per chain, picks the right backbone trace:
 *   - Proteins → C-alpha atoms (name "CA", element C) — classic cartoon.
 *   - Nucleic acids → phosphate atoms (name "P"), with a C1' fallback for the
 *     terminal residue that commonly lacks a 5'-phosphate.
 *
 * When two or more nucleic chains are present we also draw base-pair rungs
 * between the strands by pairing each nucleotide's C1' atom with the nearest
 * C1' on another chain within a cutoff distance. This is a geometric
 * heuristic, not a chemical pairing — it gets canonical B-form DNA right and
 * tolerates mis-pairs and bulges gracefully (unpaired bases simply don't get
 * a rung).
 *
 * Each tube feeds a centripetal CatmullRomCurve3 → TubeGeometry. One mesh per
 * chain + one instanced-mesh for all rungs; one material clone per chain so
 * the active preset's PBR look applies with a per-chain base colour.
 */

import { useEffect, useMemo } from 'react';
import {
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  InstancedMesh,
  Matrix4,
  MeshPhysicalMaterial,
  Quaternion,
  TubeGeometry,
  Vector3,
} from 'three';
import type { Structure } from '@luminabio/pdb-parser';
import type { Preset } from '@luminabio/scene-schema';
import { buildMaterial } from './materials';
import { NUCLEIC_RESIDUES } from './molecularTypes';

const CHAIN_HEX = [
  '#66c2a5',
  '#fc8d62',
  '#8da0cb',
  '#e78ac3',
  '#a6d854',
  '#ffd92f',
  '#e5c494',
  '#b3b3b3',
] as const;

const PROTEIN_RADIUS = 0.4;
const NUCLEIC_RADIUS = 0.55;
const TUBE_RADIAL_SEGMENTS = 10;
const SEGMENTS_PER_RESIDUE = 6;

// Rung geometry — B-form DNA has C1'···C1' distances in the ~10–11 Å range
// across a Watson-Crick pair; 12 Å gives us slack for A-form RNA and non-ideal
// geometry without pairing distant bases.
const BASE_PAIR_MAX = 12.0;
const RUNG_RADIUS = 0.13;
const RUNG_RADIAL_SEGMENTS = 12;
// Deliberately low-contrast — the strands are the hero of a DNA figure, the
// rungs are structural annotation. White/bright rungs steal the composition.
const RUNG_COLOR_HEX = '#4a5468';
const Y_AXIS = new Vector3(0, 1, 0);

type ChainKind = 'protein' | 'nucleic';

interface ChainTrace {
  chainId: string;
  kind: ChainKind;
  points: Vector3[];
  /** Per-residue C1' positions, nucleic chains only. Lines up with `points`
   *  when the trace was built from P; may be slightly offset when P was
   *  missing and C1' was the fallback — close enough for rung pairing. */
  c1Points: Vector3[];
}

function extractChainTraces(structure: Structure): ChainTrace[] {
  const traces: ChainTrace[] = [];

  for (const [chainId] of structure.chains) {
    const proteinPts: Vector3[] = [];
    const nucleicPts: Vector3[] = [];
    const c1Pts: Vector3[] = [];
    let nucleicResidueHits = 0;

    for (const res of structure.residues) {
      if (res.chainId !== chainId) continue;
      const isNucleic = NUCLEIC_RESIDUES.has(res.resName.trim().toUpperCase());
      if (isNucleic) nucleicResidueHits++;

      let caAtom: { x: number; y: number; z: number } | null = null;
      let pAtom: { x: number; y: number; z: number } | null = null;
      let c1Atom: { x: number; y: number; z: number } | null = null;

      for (let i = res.start; i <= res.end; i++) {
        const a = structure.atoms[i]!;
        const name = a.name.trim();
        if (name === 'CA' && a.element === 'C') caAtom = a;
        else if (name === 'P' && a.element === 'P') pAtom = a;
        else if ((name === "C1'" || name === 'C1*') && a.element === 'C') c1Atom = a;
      }

      if (isNucleic) {
        const anchor = pAtom ?? c1Atom;
        if (anchor) nucleicPts.push(new Vector3(anchor.x, anchor.y, anchor.z));
        if (c1Atom) c1Pts.push(new Vector3(c1Atom.x, c1Atom.y, c1Atom.z));
      } else if (caAtom) {
        proteinPts.push(new Vector3(caAtom.x, caAtom.y, caAtom.z));
      }
    }

    if (nucleicResidueHits > 0 && nucleicPts.length >= 2) {
      traces.push({ chainId, kind: 'nucleic', points: nucleicPts, c1Points: c1Pts });
    } else if (proteinPts.length >= 2) {
      traces.push({ chainId, kind: 'protein', points: proteinPts, c1Points: [] });
    }
  }

  return traces;
}

interface Rung {
  start: Vector3;
  end: Vector3;
}

/**
 * Build rungs between nucleic strands using **mutual nearest-neighbour**
 * pairing: a C1' atom `p` on chain I pairs with a C1' atom `q` on chain J
 * only if `q` is the nearest point to `p` on chain J AND `p` is the nearest
 * point to `q` on chain I, both within BASE_PAIR_MAX.
 *
 * Why mutual (not just nearest): plain nearest produces zig-zag rungs when
 * one strand bulges or has a different length, because every residue on the
 * long strand connects to its best match on the short strand even if several
 * residues share the same target. Mutual pairing is stricter and matches
 * actual Watson-Crick base-pair topology for canonical duplexes while
 * gracefully dropping bulged bases.
 */
function computeBasePairRungs(traces: readonly ChainTrace[]): Rung[] {
  const nucleic = traces.filter((t) => t.kind === 'nucleic' && t.c1Points.length > 0);
  if (nucleic.length < 2) return [];

  const maxSq = BASE_PAIR_MAX * BASE_PAIR_MAX;

  // Pre-compute each (chainIdx, resIdx)'s nearest cross-chain neighbour.
  interface NearestRec {
    cj: number;
    rj: number;
  }
  const nearest: NearestRec[][] = nucleic.map((chain) => new Array(chain.c1Points.length));

  for (let ci = 0; ci < nucleic.length; ci++) {
    const chainI = nucleic[ci]!;
    for (let ri = 0; ri < chainI.c1Points.length; ri++) {
      const p = chainI.c1Points[ri]!;
      let bestD = Infinity;
      let bestCj = -1;
      let bestRj = -1;
      for (let cj = 0; cj < nucleic.length; cj++) {
        if (cj === ci) continue;
        const chainJ = nucleic[cj]!;
        for (let rj = 0; rj < chainJ.c1Points.length; rj++) {
          const q = chainJ.c1Points[rj]!;
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dz = p.z - q.z;
          const dSq = dx * dx + dy * dy + dz * dz;
          if (dSq < bestD && dSq <= maxSq) {
            bestD = dSq;
            bestCj = cj;
            bestRj = rj;
          }
        }
      }
      nearest[ci]![ri] = { cj: bestCj, rj: bestRj };
    }
  }

  const seen = new Set<string>();
  const rungs: Rung[] = [];
  for (let ci = 0; ci < nucleic.length; ci++) {
    const chainI = nucleic[ci]!;
    for (let ri = 0; ri < chainI.c1Points.length; ri++) {
      const myNearest = nearest[ci]![ri]!;
      if (myNearest.cj === -1) continue;
      const back = nearest[myNearest.cj]![myNearest.rj];
      if (!back || back.cj !== ci || back.rj !== ri) continue; // not mutual
      const a = `${ci}:${ri}`;
      const b = `${myNearest.cj}:${myNearest.rj}`;
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      if (seen.has(key)) continue;
      seen.add(key);
      rungs.push({
        start: chainI.c1Points[ri]!,
        end: nucleic[myNearest.cj]!.c1Points[myNearest.rj]!,
      });
    }
  }

  return rungs;
}

function Rungs({ rungs }: { rungs: readonly Rung[] }) {
  const geometry = useMemo(() => new CylinderGeometry(1, 1, 1, RUNG_RADIAL_SEGMENTS, 1, false), []);
  // A rough, dark, matte physical material. Rungs are supporting cast — we
  // don't want clearcoat, bloom or env reflections stealing the eye from the
  // strands. High roughness kills specular; low envmap intensity keeps them
  // visually recessed in bright presets too.
  const material = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: new Color(RUNG_COLOR_HEX),
        roughness: 0.9,
        metalness: 0.0,
        clearcoat: 0.0,
        envMapIntensity: 0.4,
      }),
    [],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  const meshRef = (mesh: InstancedMesh | null) => {
    if (!mesh) return;
    const m = new Matrix4();
    const scale = new Vector3();
    const mid = new Vector3();
    const dir = new Vector3();
    const q = new Quaternion();
    for (let k = 0; k < rungs.length; k++) {
      const r = rungs[k]!;
      dir.subVectors(r.end, r.start);
      const length = dir.length() || 1e-6;
      dir.multiplyScalar(1 / length);
      mid.addVectors(r.start, r.end).multiplyScalar(0.5);
      q.setFromUnitVectors(Y_AXIS, dir);
      scale.set(RUNG_RADIUS, length, RUNG_RADIUS);
      m.compose(mid, q, scale);
      mesh.setMatrixAt(k, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.count = rungs.length;
    mesh.frustumCulled = false;
  };

  if (rungs.length === 0) return null;
  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, rungs.length]}
      key={`rungs-${rungs.length}`}
    />
  );
}

interface RibbonProps {
  structure: Structure;
  preset: Preset;
}

export function Ribbon({ structure, preset }: RibbonProps) {
  const traces = useMemo(() => extractChainTraces(structure), [structure]);
  const rungs = useMemo(() => computeBasePairRungs(traces), [traces]);

  const chains = useMemo(() => {
    return traces.map((trace, idx) => {
      const curve = new CatmullRomCurve3(trace.points, false, 'centripetal', 0.5);
      const segments = Math.max(16, trace.points.length * SEGMENTS_PER_RESIDUE);
      const radius = trace.kind === 'nucleic' ? NUCLEIC_RADIUS : PROTEIN_RADIUS;
      const geometry = new TubeGeometry(curve, segments, radius, TUBE_RADIAL_SEGMENTS, false);

      const material = buildMaterial(preset) as MeshPhysicalMaterial;
      material.vertexColors = false;
      material.color = new Color(CHAIN_HEX[idx % CHAIN_HEX.length]);
      material.needsUpdate = true;

      return { chainId: trace.chainId, kind: trace.kind, geometry, material };
    });
  }, [traces, preset]);

  useEffect(() => {
    return () => {
      for (const c of chains) {
        c.geometry.dispose();
        c.material.dispose();
      }
    };
  }, [chains]);

  if (chains.length === 0) return null;

  return (
    <>
      {chains.map((c) => (
        <mesh key={c.chainId} geometry={c.geometry} material={c.material} frustumCulled={false} />
      ))}
      <Rungs rungs={rungs} />
    </>
  );
}
