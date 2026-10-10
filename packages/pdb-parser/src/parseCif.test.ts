import { describe, expect, it } from 'vitest';
import { parseCif } from './parseCif.js';
import { CIF_FIXTURES } from './fixtures.js';
import { ParserError } from './errors.js';

describe('parseCif (D-012)', () => {
  it('parses a minimal single-atom block', () => {
    const s = parseCif(CIF_FIXTURES.FX_CIF_MIN);
    expect(s.source).toBe('cif');
    expect(s.atoms).toHaveLength(1);
    expect(s.atoms[0]!.element).toBe('N');
    expect(s.atoms[0]!.chainId).toBe('A');
  });

  it('parses a full block with alt-loc, ins-code and auth_* columns', () => {
    const s = parseCif(CIF_FIXTURES.FX_CIF_FULL);
    expect(s.atoms).toHaveLength(2);
    const [n, ca] = s.atoms;
    expect(n!.element).toBe('N');
    expect(ca!.element).toBe('C');
    expect(ca!.chainId).toBe('A'); // auth_asym_id
    expect(ca!.altLoc).toBe(''); // '.' token
    expect(ca!.iCode).toBe(''); // '?' token
  });

  it('handles single-quoted values', () => {
    const s = parseCif(CIF_FIXTURES.FX_CIF_QUOTED);
    expect(s.atoms).toHaveLength(1);
    expect(s.atoms[0]!.name).toBe('N');
    expect(s.atoms[0]!.element).toBe('N');
  });

  it('rejects multi-datablock files', () => {
    expect(() => parseCif(CIF_FIXTURES.FX_CIF_MULTIBLOCK)).toThrow(ParserError);
    try {
      parseCif(CIF_FIXTURES.FX_CIF_MULTIBLOCK);
    } catch (e) {
      expect((e as ParserError).code).toBe('MultipleDataBlocks');
    }
  });
});
