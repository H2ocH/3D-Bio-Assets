import { describe, expect, it } from 'vitest';
import { bondsFromConect, inferBonds } from './inferBonds.js';
import { parsePdb } from './parsePdb.js';
import { PDB_FIXTURES } from './fixtures.js';
import type { Atom } from './types.js';

const atom = (overrides: Partial<Atom>): Atom => ({
  serial: 1,
  element: 'C',
  name: 'X',
  altLoc: '',
  resName: 'XXX',
  chainId: 'A',
  resSeq: 1,
  iCode: '',
  x: 0,
  y: 0,
  z: 0,
  occupancy: 1,
  tempFactor: 0,
  isHetatm: false,
  ...overrides,
});

describe('inferBonds (D-014)', () => {
  it('returns empty for 0 or 1 atoms', () => {
    expect(inferBonds([]).bonds.length).toBe(0);
    expect(inferBonds([atom({})]).bonds.length).toBe(0);
  });

  it('two C atoms at 1.5 Å bond', () => {
    const r = inferBonds([atom({ serial: 1 }), atom({ serial: 2, x: 1.5 })]);
    expect(r.bonds.length).toBe(2);
    expect([r.bonds[0], r.bonds[1]]).toEqual([0, 1]);
  });

  it('two C atoms at 5 Å do NOT bond', () => {
    const r = inferBonds([atom({ serial: 1 }), atom({ serial: 2, x: 5 })]);
    expect(r.bonds.length).toBe(0);
  });

  it('overlapping atoms are rejected (altloc duplicates)', () => {
    const r = inferBonds([atom({ serial: 1 }), atom({ serial: 2, x: 0.1 })]);
    expect(r.bonds.length).toBe(0);
  });

  it('ignores inter-altloc bonds when altlocs differ', () => {
    const r = inferBonds([
      atom({ serial: 1, altLoc: 'A' }),
      atom({ serial: 2, altLoc: 'B', x: 1.5 }),
    ]);
    expect(r.bonds.length).toBe(0);
  });

  it('finds all 4 C-H bonds in methane via inference alone', () => {
    const atoms: Atom[] = [
      atom({ serial: 1, element: 'C' }),
      atom({ serial: 2, element: 'H', x: 0.629, y: 0.629, z: 0.629 }),
      atom({ serial: 3, element: 'H', x: -0.629, y: -0.629, z: 0.629 }),
      atom({ serial: 4, element: 'H', x: -0.629, y: 0.629, z: -0.629 }),
      atom({ serial: 5, element: 'H', x: 0.629, y: -0.629, z: -0.629 }),
    ];
    const r = inferBonds(atoms);
    expect(r.bonds.length / 2).toBe(4);
  });

  it('is O(n)-ish on a 10k-atom random cloud', () => {
    const atoms: Atom[] = [];
    const rng = mulberry32(42);
    for (let i = 0; i < 10_000; i++) {
      atoms.push(atom({ serial: i + 1, x: rng() * 100, y: rng() * 100, z: rng() * 100 }));
    }
    const t0 = performance.now();
    const r = inferBonds(atoms);
    const elapsed = performance.now() - t0;
    // Loose budget — just assert this isn't quadratic.
    expect(elapsed).toBeLessThan(2000);
    expect(r.bonds.length).toBeGreaterThanOrEqual(0);
  });
});

describe('bondsFromConect', () => {
  it('maps CONECT serials to atom indices and dedupes pairs', () => {
    const atoms = [atom({ serial: 10 }), atom({ serial: 20 }), atom({ serial: 30 })];
    const bonds = bondsFromConect(atoms, [
      [10, 20],
      [20, 10], // duplicate
      [20, 30],
      [10, 99], // 99 unknown → dropped
    ]);
    expect(bonds.length / 2).toBe(2);
  });
});

describe('CONECT backfill in finalize', () => {
  it('CH4 CONECT yields exactly 4 bonds', () => {
    const s = parsePdb(PDB_FIXTURES.FX_METHANE);
    expect(s.bonds.length / 2).toBe(4);
  });
});

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
