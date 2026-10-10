import { describe, expect, it } from 'vitest';
import {
  CPK,
  COVALENT_RADII,
  ELEMENTS,
  ELEMENT_SYMBOLS,
  UNKNOWN_ELEMENT,
  VDW_RADII,
  normalizeElement,
  type Element,
} from './elements.js';

describe('elements', () => {
  it('covers atomic numbers 1 through 96 with no gaps', () => {
    expect(ELEMENT_SYMBOLS.length).toBe(96);
    const seen = new Set<number>();
    for (const sym of ELEMENT_SYMBOLS) {
      const data = ELEMENTS[sym];
      expect(data.atomicNumber).toBeGreaterThanOrEqual(1);
      expect(data.atomicNumber).toBeLessThanOrEqual(96);
      expect(seen.has(data.atomicNumber)).toBe(false);
      seen.add(data.atomicNumber);
    }
    for (let z = 1; z <= 96; z++) expect(seen.has(z)).toBe(true);
  });

  it('every element has a linear-space CPK triple in [0,1]', () => {
    for (const sym of ELEMENT_SYMBOLS) {
      const [r, g, b] = CPK[sym];
      for (const c of [r, g, b]) {
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThanOrEqual(1);
        expect(Number.isFinite(c)).toBe(true);
      }
    }
  });

  it('every element has positive finite VDW and covalent radii', () => {
    for (const sym of ELEMENT_SYMBOLS) {
      expect(VDW_RADII[sym]).toBeGreaterThan(0);
      expect(COVALENT_RADII[sym]).toBeGreaterThan(0);
      expect(VDW_RADII[sym]).toBeLessThan(5);
      expect(COVALENT_RADII[sym]).toBeLessThan(3);
    }
  });

  it('well-known values are correct', () => {
    expect(ELEMENTS.H.atomicNumber).toBe(1);
    expect(ELEMENTS.C.atomicNumber).toBe(6);
    expect(ELEMENTS.Fe.atomicNumber).toBe(26);
    expect(ELEMENTS.Cm.atomicNumber).toBe(96);

    // Carbon covalent radius ~0.76 Å (Cordero 2008)
    expect(COVALENT_RADII.C).toBeCloseTo(0.76, 2);
    // Oxygen VDW ~1.52 Å (Bondi)
    expect(VDW_RADII.O).toBeCloseTo(1.52, 2);
  });

  describe('normalizeElement', () => {
    const cases: Array<[string, Element | null]> = [
      ['C', 'C'],
      ['N', 'N'],
      ['FE', 'Fe'],
      ['Fe', 'Fe'],
      ['fe', 'Fe'],
      ['fE', 'Fe'],
      [' Fe ', 'Fe'],
      ['Ca', 'Ca'],
      ['CA', 'Ca'], // ambiguous w/ "C alpha", but as an element token it reads Ca
      ['Zz', null],
      ['', null],
      ['   ', null],
      ['123', null],
    ];
    for (const [input, expected] of cases) {
      it(`${JSON.stringify(input)} → ${JSON.stringify(expected)}`, () => {
        expect(normalizeElement(input)).toBe(expected);
      });
    }
  });

  it('UNKNOWN_ELEMENT is a safe fallback', () => {
    expect(UNKNOWN_ELEMENT.vdwRadius).toBeGreaterThan(0);
    expect(UNKNOWN_ELEMENT.covalentRadius).toBeGreaterThan(0);
  });
});
