import { describe, expect, it } from 'vitest';
import { parsePdb } from './parsePdb.js';
import { PDB_FIXTURES } from './fixtures.js';
import { ParserError } from './errors.js';

describe('parsePdb (D-011)', () => {
  it('parses a water molecule', () => {
    const s = parsePdb(PDB_FIXTURES.FX_WATER);
    expect(s.source).toBe('pdb');
    expect(s.atoms).toHaveLength(3);
    expect(s.atoms[0]!.element).toBe('O');
    expect(s.atoms[1]!.element).toBe('H');
    expect(s.atoms[0]!.isHetatm).toBe(true);
    expect(s.chains.size).toBe(1);
    expect(s.residues).toHaveLength(1);
    expect(s.bonds.length / 2).toBeGreaterThanOrEqual(2); // O-H and O-H
  });

  it('uses CONECT records for CH4 and emits exactly 4 C-H bonds', () => {
    const s = parsePdb(PDB_FIXTURES.FX_METHANE);
    expect(s.atoms).toHaveLength(5);
    expect(s.bonds.length / 2).toBe(4);
    // all bonds involve atom 0 (the central C)
    for (let k = 0; k < s.bonds.length; k += 2) {
      expect(s.bonds[k]).toBe(0);
      expect(s.bonds[k + 1]).toBeGreaterThan(0);
    }
  });

  it('groups residues and chains in a 2-residue dipeptide', () => {
    const s = parsePdb(PDB_FIXTURES.FX_DIPEPTIDE);
    expect(s.atoms).toHaveLength(9);
    expect(s.residues).toHaveLength(2);
    expect(s.residues[0]!.resName).toBe('ALA');
    expect(s.residues[1]!.resName).toBe('GLY');
    const chainA = s.chains.get('A');
    expect(chainA).toEqual({ start: 0, end: 8 });
  });

  it('builds two chain entries', () => {
    const s = parsePdb(PDB_FIXTURES.FX_TWO_CHAINS);
    expect(s.chains.size).toBe(2);
    expect(s.chains.get('A')).toEqual({ start: 0, end: 1 });
    expect(s.chains.get('B')).toEqual({ start: 2, end: 3 });
  });

  it('infers elements when the element column is blank (D-015)', () => {
    const s = parsePdb(PDB_FIXTURES.FX_BLANK_ELEMENT);
    expect(s.atoms).toHaveLength(4);
    const [n, ca, c, o] = s.atoms;
    expect(n!.element).toBe('N');
    expect(ca!.element).toBe('C'); // CA = Carbon alpha, not Calcium
    expect(c!.element).toBe('C');
    expect(o!.element).toBe('O');
  });

  it('preserves alt-loc identifiers', () => {
    const s = parsePdb(PDB_FIXTURES.FX_ALTLOC);
    expect(s.atoms).toHaveLength(4);
    expect(s.atoms[0]!.altLoc).toBe('A');
    expect(s.atoms[1]!.altLoc).toBe('B');
  });

  it('stops at the first ENDMDL for NMR multi-model files', () => {
    const s = parsePdb(PDB_FIXTURES.FX_MULTIMODEL);
    expect(s.atoms).toHaveLength(2);
    expect(s.atoms[0]!.x).toBe(0.0);
  });

  it('handles CRLF line endings and a UTF-8 BOM', () => {
    const s = parsePdb(PDB_FIXTURES.FX_CRLF);
    expect(s.atoms).toHaveLength(2);
    expect(s.atoms[0]!.element).toBe('N');
  });

  it('resolves iron with a two-letter element column', () => {
    const s = parsePdb(PDB_FIXTURES.FX_IRON);
    expect(s.atoms[0]!.element).toBe('Fe');
    expect(s.atoms[0]!.isHetatm).toBe(true);
  });

  it('warns on malformed coordinates but keeps the valid atoms', () => {
    const s = parsePdb(PDB_FIXTURES.FX_WARNINGS);
    expect(s.atoms).toHaveLength(2); // the X.XXX row is skipped
    expect(s.warnings.some((w) => /malformed coordinates/.test(w))).toBe(true);
  });

  it('refuses an empty file via NoAtomsFound', () => {
    expect(() => parsePdb('END\n')).toThrow(ParserError);
    try {
      parsePdb('END\n');
    } catch (e) {
      expect(e).toBeInstanceOf(ParserError);
      expect((e as ParserError).code).toBe('NoAtomsFound');
    }
  });

  it('is deterministic: same bytes → identical structure (D-011)', () => {
    const a = parsePdb(PDB_FIXTURES.FX_DIPEPTIDE);
    const b = parsePdb(PDB_FIXTURES.FX_DIPEPTIDE);
    expect(a.atoms.length).toBe(b.atoms.length);
    for (let i = 0; i < a.atoms.length; i++) {
      expect(a.atoms[i]).toEqual(b.atoms[i]);
    }
    expect(Array.from(a.bonds)).toEqual(Array.from(b.bonds));
  });

  it('computes bbox and centroid correctly', () => {
    const s = parsePdb(PDB_FIXTURES.FX_TWO_CHAINS);
    expect(s.bbox.min).toEqual([0, 0, 0]);
    expect(s.bbox.max[0]).toBeCloseTo(11.458, 3);
    expect(s.centroid[0]).toBeCloseTo((0 + 1.458 + 10 + 11.458) / 4, 3);
  });
});
