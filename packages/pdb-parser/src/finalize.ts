/**
 * Shared finalisation path: builds residue index, chain map, bbox, centroid,
 * runs bond inference per the chosen mode, and emits a Structure.
 */

import { bondsFromConect, inferBonds } from './inferBonds.js';
import { ParserError } from './errors.js';
import { SOFT_ATOM_LIMIT } from './limits.js';
import type { Atom, ResidueIndex, Structure, Vec3 } from './types.js';

export interface FinalizeInput {
  atoms: Atom[];
  conect: ReadonlyArray<readonly [number, number]>;
  warnings: string[];
  source: 'pdb' | 'cif';
  bondsMode: 'infer' | 'conect' | 'auto';
}

export function finalize(input: FinalizeInput): Structure {
  const { atoms, conect, warnings, source, bondsMode } = input;

  if (atoms.length === 0) {
    throw new ParserError('NoAtomsFound', 'No ATOM/HETATM records parsed.');
  }

  if (atoms.length > SOFT_ATOM_LIMIT) {
    warnings.push(
      `atom count ${atoms.length.toLocaleString()} exceeds soft limit ` +
        `(${SOFT_ATOM_LIMIT.toLocaleString()}); rendering may degrade.`,
    );
  }

  // bbox / centroid in one pass
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let sx = 0;
  let sy = 0;
  let sz = 0;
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
  const bbox = {
    min: [minX, minY, minZ] as Vec3,
    max: [maxX, maxY, maxZ] as Vec3,
  };
  const centroid: Vec3 = [sx / n, sy / n, sz / n];

  // Residue + chain indices
  const residues: ResidueIndex[] = [];
  const chains = new Map<string, { start: number; end: number }>();
  let cur: ResidueIndex | null = null;
  for (let i = 0; i < atoms.length; i++) {
    const a = atoms[i]!;
    const existing = chains.get(a.chainId);
    if (existing) existing.end = i;
    else chains.set(a.chainId, { start: i, end: i });

    if (
      cur !== null &&
      cur.chainId === a.chainId &&
      cur.resSeq === a.resSeq &&
      cur.iCode === a.iCode
    ) {
      cur.end = i;
    } else {
      cur = {
        chainId: a.chainId,
        resSeq: a.resSeq,
        iCode: a.iCode,
        resName: a.resName,
        start: i,
        end: i,
      };
      residues.push(cur);
    }
  }

  // Bonds
  let bonds: Uint32Array;
  if (bondsMode === 'conect') {
    bonds = bondsFromConect(atoms, conect);
  } else if (bondsMode === 'infer') {
    bonds = inferBonds(atoms).bonds;
  } else {
    // 'auto': use CONECT when present AND covers more than just HETATMs, else infer.
    const hasConect = conect.length > 0;
    bonds = hasConect ? bondsFromConect(atoms, conect) : inferBonds(atoms).bonds;
    if (hasConect && bonds.length / 2 < atoms.length * 0.1) {
      // Likely CONECT only covers HETATMs; back-fill polymer bonds via inference.
      const inferred = inferBonds(atoms).bonds;
      const seen = new Set<string>();
      for (let k = 0; k < bonds.length; k += 2) {
        seen.add(`${bonds[k]}:${bonds[k + 1]}`);
      }
      const merged: number[] = Array.from(bonds);
      for (let k = 0; k < inferred.length; k += 2) {
        const key = `${inferred[k]}:${inferred[k + 1]}`;
        if (!seen.has(key)) {
          merged.push(inferred[k]!, inferred[k + 1]!);
          seen.add(key);
        }
      }
      bonds = new Uint32Array(merged);
    }
  }

  return {
    atoms,
    bonds,
    chains,
    residues,
    bbox,
    centroid,
    source,
    warnings,
  };
}
