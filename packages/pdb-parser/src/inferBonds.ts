/**
 * Bond inference via a uniform spatial grid. D-014.
 *
 * For every atom, consider neighbours in the 27 adjacent cells whose
 * side length equals (max covalent radius × 2 + tolerance). Two atoms
 * bond when distance ≤ radiusA + radiusB + tolerance and distance ≥ 0.4 Å
 * (filters out overlapping atoms in multi-model files).
 *
 * O(n) expected on typical biological inputs. Deterministic order:
 * emitted as (lo, hi) pairs sorted by (lo asc, hi asc).
 */

import { COVALENT_RADII } from '@luminabio/scene-schema';
import type { Atom } from './types.js';

const DEFAULT_TOLERANCE = 0.4;
const MIN_BOND_DISTANCE = 0.4;
const MAX_COVALENT = Math.max(...Object.values(COVALENT_RADII));
const DEFAULT_CELL_SIZE = MAX_COVALENT * 2 + DEFAULT_TOLERANCE;

export interface InferBondsResult {
  bonds: Uint32Array;
  elapsedMs: number;
}

export function inferBonds(
  atoms: readonly Atom[],
  tolerance = DEFAULT_TOLERANCE,
): InferBondsResult {
  const t0 = performance.now();
  const n = atoms.length;
  if (n < 2) return { bonds: new Uint32Array(0), elapsedMs: performance.now() - t0 };

  const cellSize = DEFAULT_CELL_SIZE;
  const inv = 1 / cellSize;

  // Compute bbox
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  for (const a of atoms) {
    if (a.x < minX) minX = a.x;
    if (a.y < minY) minY = a.y;
    if (a.z < minZ) minZ = a.z;
  }

  // Hash each atom into a cell using string keys. For ≤ 500k atoms this is fast enough;
  // flat typed-array indexing would be a micro-opt we can revisit if we ever hit it.
  const grid = new Map<string, number[]>();
  const toKey = (ix: number, iy: number, iz: number): string => `${ix},${iy},${iz}`;

  const cells = new Int32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = atoms[i]!;
    const ix = Math.floor((a.x - minX) * inv);
    const iy = Math.floor((a.y - minY) * inv);
    const iz = Math.floor((a.z - minZ) * inv);
    cells[i * 3] = ix;
    cells[i * 3 + 1] = iy;
    cells[i * 3 + 2] = iz;
    const k = toKey(ix, iy, iz);
    const bucket = grid.get(k);
    if (bucket) bucket.push(i);
    else grid.set(k, [i]);
  }

  const bonds: number[] = [];
  const minSq = MIN_BOND_DISTANCE * MIN_BOND_DISTANCE;

  for (let i = 0; i < n; i++) {
    const a = atoms[i]!;
    const rA = COVALENT_RADII[a.element];
    const ix = cells[i * 3]!;
    const iy = cells[i * 3 + 1]!;
    const iz = cells[i * 3 + 2]!;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const bucket = grid.get(toKey(ix + dx, iy + dy, iz + dz));
          if (!bucket) continue;
          for (const j of bucket) {
            if (j <= i) continue;
            const b = atoms[j]!;
            if (a.altLoc && b.altLoc && a.altLoc !== b.altLoc) continue;
            const rB = COVALENT_RADII[b.element];
            const cutoff = rA + rB + tolerance;
            const cutoffSq = cutoff * cutoff;
            const ddx = a.x - b.x;
            const ddy = a.y - b.y;
            const ddz = a.z - b.z;
            const d2 = ddx * ddx + ddy * ddy + ddz * ddz;
            if (d2 >= minSq && d2 <= cutoffSq) {
              bonds.push(i, j);
            }
          }
        }
      }
    }
  }

  const out = new Uint32Array(bonds);
  return { bonds: out, elapsedMs: performance.now() - t0 };
}

/**
 * Convert CONECT records (keyed on PDB serial numbers) to atom-index pairs
 * suitable for Structure.bonds. Unknown serials are dropped silently.
 */
export function bondsFromConect(
  atoms: readonly Atom[],
  conect: readonly (readonly [number, number])[],
): Uint32Array {
  const serialToIndex = new Map<number, number>();
  for (let i = 0; i < atoms.length; i++) serialToIndex.set(atoms[i]!.serial, i);

  const pairs = new Set<string>();
  const out: number[] = [];
  for (const [a, b] of conect) {
    const ia = serialToIndex.get(a);
    const ib = serialToIndex.get(b);
    if (ia === undefined || ib === undefined || ia === ib) continue;
    const lo = Math.min(ia, ib);
    const hi = Math.max(ia, ib);
    const key = `${lo}:${hi}`;
    if (pairs.has(key)) continue;
    pairs.add(key);
    out.push(lo, hi);
  }
  return new Uint32Array(out);
}
