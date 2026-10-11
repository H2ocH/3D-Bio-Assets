/**
 * Synthetic demo structure shown in the Studio before the user drops a file.
 *
 * Generates a short alpha helix (~400 atoms, 7 atoms per residue) so the first
 * frame on /studio is already a convincing molecular render — no empty state,
 * no dropzone wall. The dropzone becomes a corner card that overlays the demo.
 *
 * Geometry: standard alpha helix (3.6 residues per turn, 1.5 Å rise, 2.3 Å
 * radius) with N, CA, C, O backbone + CB, CG, CD side-chain stubs per residue.
 */

import { inferBonds, type Atom, type ResidueIndex, type Structure } from '@luminabio/pdb-parser';
import type { Element } from '@luminabio/scene-schema';

const RESIDUES = 50;
const RISE = 1.5;
const RADIUS = 2.3;
const RESIDUES_PER_TURN = 3.6;

interface AtomSpec {
  name: string;
  element: Element;
  // Offsets relative to the CA of the residue (local frame along the helix axis).
  dx: number;
  dy: number;
  dz: number;
}

// Backbone + three side-chain carbons so each residue has visible mass.
const PER_RESIDUE: readonly AtomSpec[] = [
  { name: 'N', element: 'N', dx: -0.5, dy: 0.0, dz: -0.9 },
  { name: 'CA', element: 'C', dx: 0.0, dy: 0.0, dz: 0.0 },
  { name: 'C', element: 'C', dx: 0.8, dy: 0.0, dz: 0.8 },
  { name: 'O', element: 'O', dx: 1.4, dy: 1.0, dz: 1.1 },
  { name: 'CB', element: 'C', dx: 0.6, dy: -1.4, dz: -0.3 },
  { name: 'CG', element: 'C', dx: 1.6, dy: -2.2, dz: 0.4 },
  { name: 'CD', element: 'C', dx: 2.6, dy: -2.9, dz: -0.3 },
] as const;

const RESIDUE_NAMES = [
  'ALA',
  'LEU',
  'VAL',
  'ILE',
  'GLU',
  'LYS',
  'ARG',
  'ASP',
  'SER',
  'THR',
] as const;

export function createDemoStructure(): Structure {
  const atoms: Atom[] = [];
  const residues: ResidueIndex[] = [];
  const chainId = 'A';
  let serial = 1;

  for (let i = 0; i < RESIDUES; i++) {
    const angle = (i * 2 * Math.PI) / RESIDUES_PER_TURN;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // CA of this residue, positioned on the helix.
    const caX = RADIUS * cos;
    const caZ = RADIUS * sin;
    const caY = i * RISE - (RESIDUES * RISE) / 2;

    const resStart = atoms.length;
    for (const spec of PER_RESIDUE) {
      // Rotate the local (dx, dz) offset around the helix axis so the side
      // chains point outward and the backbone wraps.
      const x = caX + spec.dx * cos - spec.dz * sin;
      const z = caZ + spec.dx * sin + spec.dz * cos;
      const y = caY + spec.dy;
      atoms.push({
        serial: serial++,
        element: spec.element,
        name: spec.name,
        altLoc: '',
        resName: RESIDUE_NAMES[i % RESIDUE_NAMES.length]!,
        chainId,
        resSeq: i + 1,
        iCode: '',
        x,
        y,
        z,
        occupancy: 1,
        tempFactor: 20,
        isHetatm: false,
      });
    }
    residues.push({
      chainId,
      resSeq: i + 1,
      iCode: '',
      resName: RESIDUE_NAMES[i % RESIDUE_NAMES.length]!,
      start: resStart,
      end: atoms.length - 1,
    });
  }

  const { bonds } = inferBonds(atoms);
  const chains = new Map<string, { start: number; end: number }>();
  chains.set(chainId, { start: 0, end: atoms.length - 1 });

  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity;
  let maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity;
  let sx = 0,
    sy = 0,
    sz = 0;
  for (const a of atoms) {
    if (a.x < minX) minX = a.x;
    if (a.y < minY) minY = a.y;
    if (a.z < minZ) minZ = a.z;
    if (a.x > maxX) maxX = a.x;
    if (a.y > maxY) maxY = a.y;
    if (a.z > maxZ) maxZ = a.z;
    sx += a.x;
    sy += a.y;
    sz += a.z;
  }
  const n = atoms.length;

  return {
    atoms,
    bonds,
    chains,
    residues,
    bbox: { min: [minX, minY, minZ], max: [maxX, maxY, maxZ] },
    centroid: [sx / n, sy / n, sz / n],
    source: 'pdb',
    warnings: [],
  };
}
