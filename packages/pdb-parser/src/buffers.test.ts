import { describe, expect, it } from 'vitest';
import { toRenderBuffers } from './buffers.js';
import { parsePdb } from './parsePdb.js';
import { PDB_FIXTURES } from './fixtures.js';

describe('toRenderBuffers (D-016)', () => {
  const s = parsePdb(PDB_FIXTURES.FX_DIPEPTIDE);

  it('builds parallel typed arrays of the right lengths', () => {
    const b = toRenderBuffers(s);
    expect(b.positions.length).toBe(s.atoms.length * 3);
    expect(b.radii.length).toBe(s.atoms.length);
    expect(b.colors.length).toBe(s.atoms.length * 3);
    expect(b.bondA.length).toBe(s.bonds.length / 2);
    expect(b.bondB.length).toBe(s.bonds.length / 2);
  });

  it('positions mirror the input atom coordinates', () => {
    const b = toRenderBuffers(s);
    expect(b.positions[0]).toBeCloseTo(s.atoms[0]!.x);
    expect(b.positions[1]).toBeCloseTo(s.atoms[0]!.y);
    expect(b.positions[2]).toBeCloseTo(s.atoms[0]!.z);
  });

  it('element colour mode gives CPK colours', () => {
    const b = toRenderBuffers(s, { colorMode: 'element' });
    // N atom should be bluish (dominant blue channel)
    const nIdx = s.atoms.findIndex((a) => a.element === 'N');
    expect(nIdx).toBeGreaterThanOrEqual(0);
    const [r, g, blue] = [b.colors[nIdx * 3]!, b.colors[nIdx * 3 + 1]!, b.colors[nIdx * 3 + 2]!];
    expect(blue).toBeGreaterThan(r);
    expect(blue).toBeGreaterThan(g);
  });

  it('chain colour mode is constant across a chain', () => {
    const s2 = parsePdb(PDB_FIXTURES.FX_TWO_CHAINS);
    const b = toRenderBuffers(s2, { colorMode: 'chain' });
    const [r0, g0, b0] = [b.colors[0]!, b.colors[1]!, b.colors[2]!];
    const [r1, g1, b1] = [b.colors[3]!, b.colors[4]!, b.colors[5]!];
    expect([r0, g0, b0]).toEqual([r1, g1, b1]);

    // chain B should be a different colour from chain A
    const [r2, g2, b2] = [b.colors[6]!, b.colors[7]!, b.colors[8]!];
    expect([r2, g2, b2]).not.toEqual([r0, g0, b0]);
  });

  it('brand mode without colours falls back to CPK', () => {
    const b = toRenderBuffers(s, { colorMode: 'brand' });
    expect(b.colors.length).toBe(s.atoms.length * 3);
  });

  it('brand mode with hex colours assigns one colour per chain', () => {
    const s2 = parsePdb(PDB_FIXTURES.FX_TWO_CHAINS);
    const b = toRenderBuffers(s2, {
      colorMode: 'brand',
      brandColors: ['#ff0000', '#00ff00'],
    });
    // Chain A → red (R dominates)
    expect(b.colors[0]).toBeGreaterThan(b.colors[1]!);
    expect(b.colors[0]).toBeGreaterThan(b.colors[2]!);
    // Chain B → green
    expect(b.colors[7]).toBeGreaterThan(b.colors[6]!);
    expect(b.colors[7]).toBeGreaterThan(b.colors[8]!);
  });
});
