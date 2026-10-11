/**
 * Element reference tables (atomic numbers 1–96, H → Cm).
 *
 * - CPK  : Jmol default colours, converted sRGB → linear-space floats [0,1].
 * - VDW  : Bondi (1964) + Mantina (2009) fallbacks. Ångström.
 * - COV  : Cordero (2008) consensus covalent radii. Ångström.
 *
 * The parser depends on COVALENT_RADII (bond inference).
 * The renderer depends on CPK + VDW_RADII.
 */

export type Element =
  | 'H'
  | 'He'
  | 'Li'
  | 'Be'
  | 'B'
  | 'C'
  | 'N'
  | 'O'
  | 'F'
  | 'Ne'
  | 'Na'
  | 'Mg'
  | 'Al'
  | 'Si'
  | 'P'
  | 'S'
  | 'Cl'
  | 'Ar'
  | 'K'
  | 'Ca'
  | 'Sc'
  | 'Ti'
  | 'V'
  | 'Cr'
  | 'Mn'
  | 'Fe'
  | 'Co'
  | 'Ni'
  | 'Cu'
  | 'Zn'
  | 'Ga'
  | 'Ge'
  | 'As'
  | 'Se'
  | 'Br'
  | 'Kr'
  | 'Rb'
  | 'Sr'
  | 'Y'
  | 'Zr'
  | 'Nb'
  | 'Mo'
  | 'Tc'
  | 'Ru'
  | 'Rh'
  | 'Pd'
  | 'Ag'
  | 'Cd'
  | 'In'
  | 'Sn'
  | 'Sb'
  | 'Te'
  | 'I'
  | 'Xe'
  | 'Cs'
  | 'Ba'
  | 'La'
  | 'Ce'
  | 'Pr'
  | 'Nd'
  | 'Pm'
  | 'Sm'
  | 'Eu'
  | 'Gd'
  | 'Tb'
  | 'Dy'
  | 'Ho'
  | 'Er'
  | 'Tm'
  | 'Yb'
  | 'Lu'
  | 'Hf'
  | 'Ta'
  | 'W'
  | 'Re'
  | 'Os'
  | 'Ir'
  | 'Pt'
  | 'Au'
  | 'Hg'
  | 'Tl'
  | 'Pb'
  | 'Bi'
  | 'Po'
  | 'At'
  | 'Rn'
  | 'Fr'
  | 'Ra'
  | 'Ac'
  | 'Th'
  | 'Pa'
  | 'U'
  | 'Np'
  | 'Pu'
  | 'Am'
  | 'Cm';

export interface ElementData {
  readonly atomicNumber: number;
  readonly symbol: Element;
  /** Linear-space RGB in [0,1], computed from the Jmol default sRGB hex. */
  readonly cpk: readonly [number, number, number];
  /** Van der Waals radius, Ångström. */
  readonly vdwRadius: number;
  /** Covalent radius (single bond), Ångström. */
  readonly covalentRadius: number;
}

const srgbToLinear = (c: number): number =>
  c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

const hex = (s: string): readonly [number, number, number] => {
  const r = parseInt(s.slice(1, 3), 16) / 255;
  const g = parseInt(s.slice(3, 5), 16) / 255;
  const b = parseInt(s.slice(5, 7), 16) / 255;
  return [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)] as const;
};

type Row = readonly [Element, number, string, number, number];

// [symbol, Z, jmol-sRGB-hex, vdwRadius, covalentRadius]
const ROWS: readonly Row[] = [
  ['H', 1, '#ffffff', 1.2, 0.31],
  ['He', 2, '#d9ffff', 1.4, 0.28],
  ['Li', 3, '#cc80ff', 1.82, 1.28],
  ['Be', 4, '#c2ff00', 1.53, 0.96],
  ['B', 5, '#ffb5b5', 1.92, 0.84],
  // Carbon brightened from Jmol's dark `#909090` so it reads on light and
  // dark backdrops in a linear-space PBR pipeline. Nitrogen gets a slight
  // lift too — pure Jmol blue was so saturated it looked black at the edges.
  ['C', 6, '#b8b8b8', 1.7, 0.76],
  ['N', 7, '#4a74ff', 1.55, 0.71],
  ['O', 8, '#ff0d0d', 1.52, 0.66],
  ['F', 9, '#90e050', 1.47, 0.57],
  ['Ne', 10, '#b3e3f5', 1.54, 0.58],
  ['Na', 11, '#ab5cf2', 2.27, 1.66],
  ['Mg', 12, '#8aff00', 1.73, 1.41],
  ['Al', 13, '#bfa6a6', 1.84, 1.21],
  ['Si', 14, '#f0c8a0', 2.1, 1.11],
  ['P', 15, '#ff8000', 1.8, 1.07],
  ['S', 16, '#ffff30', 1.8, 1.05],
  ['Cl', 17, '#1ff01f', 1.75, 1.02],
  ['Ar', 18, '#80d1e3', 1.88, 1.06],
  ['K', 19, '#8f40d4', 2.75, 2.03],
  ['Ca', 20, '#3dff00', 2.31, 1.76],
  ['Sc', 21, '#e6e6e6', 2.11, 1.7],
  ['Ti', 22, '#bfc2c7', 2.0, 1.6],
  ['V', 23, '#a6a6ab', 2.0, 1.53],
  ['Cr', 24, '#8a99c7', 2.0, 1.39],
  ['Mn', 25, '#9c7ac7', 2.0, 1.39],
  ['Fe', 26, '#e06633', 2.0, 1.32],
  ['Co', 27, '#f090a0', 2.0, 1.26],
  ['Ni', 28, '#50d050', 1.63, 1.24],
  ['Cu', 29, '#c88033', 1.4, 1.32],
  ['Zn', 30, '#7d80b0', 1.39, 1.22],
  ['Ga', 31, '#c28f8f', 1.87, 1.22],
  ['Ge', 32, '#668f8f', 2.11, 1.2],
  ['As', 33, '#bd80e3', 1.85, 1.19],
  ['Se', 34, '#ffa100', 1.9, 1.2],
  ['Br', 35, '#a62929', 1.85, 1.2],
  ['Kr', 36, '#5cb8d1', 2.02, 1.16],
  ['Rb', 37, '#702eb0', 3.03, 2.2],
  ['Sr', 38, '#00ff00', 2.49, 1.95],
  ['Y', 39, '#94ffff', 2.3, 1.9],
  ['Zr', 40, '#94e0e0', 2.15, 1.75],
  ['Nb', 41, '#73c2c9', 2.1, 1.64],
  ['Mo', 42, '#54b5b5', 2.1, 1.54],
  ['Tc', 43, '#3b9e9e', 2.05, 1.47],
  ['Ru', 44, '#248f8f', 2.05, 1.46],
  ['Rh', 45, '#0a7d8c', 2.0, 1.42],
  ['Pd', 46, '#006985', 2.05, 1.39],
  ['Ag', 47, '#c0c0c0', 2.1, 1.45],
  ['Cd', 48, '#ffd98f', 2.2, 1.44],
  ['In', 49, '#a67573', 2.2, 1.42],
  ['Sn', 50, '#668080', 1.93, 1.39],
  ['Sb', 51, '#9e63b5', 2.17, 1.39],
  ['Te', 52, '#d47a00', 2.06, 1.38],
  ['I', 53, '#940094', 1.98, 1.39],
  ['Xe', 54, '#429eb0', 2.16, 1.4],
  ['Cs', 55, '#57178f', 3.43, 2.44],
  ['Ba', 56, '#00c900', 2.68, 2.15],
  ['La', 57, '#70d4ff', 2.4, 2.07],
  ['Ce', 58, '#ffffc7', 2.35, 2.04],
  ['Pr', 59, '#d9ffc7', 2.39, 2.03],
  ['Nd', 60, '#c7ffc7', 2.29, 2.01],
  ['Pm', 61, '#a3ffc7', 2.36, 1.99],
  ['Sm', 62, '#8fffc7', 2.29, 1.98],
  ['Eu', 63, '#61ffc7', 2.33, 1.98],
  ['Gd', 64, '#45ffc7', 2.37, 1.96],
  ['Tb', 65, '#30ffc7', 2.21, 1.94],
  ['Dy', 66, '#1fffc7', 2.29, 1.92],
  ['Ho', 67, '#00ff9c', 2.16, 1.92],
  ['Er', 68, '#00e675', 2.35, 1.89],
  ['Tm', 69, '#00d452', 2.27, 1.9],
  ['Yb', 70, '#00bf38', 2.42, 1.87],
  ['Lu', 71, '#00ab24', 2.21, 1.87],
  ['Hf', 72, '#4dc2ff', 2.12, 1.75],
  ['Ta', 73, '#4da6ff', 2.17, 1.7],
  ['W', 74, '#2194d6', 2.1, 1.62],
  ['Re', 75, '#267dab', 2.17, 1.51],
  ['Os', 76, '#266696', 2.16, 1.44],
  ['Ir', 77, '#175487', 2.02, 1.41],
  ['Pt', 78, '#d0d0e0', 2.09, 1.36],
  ['Au', 79, '#ffd123', 2.17, 1.36],
  ['Hg', 80, '#b8b8d0', 2.09, 1.32],
  ['Tl', 81, '#a6544d', 1.96, 1.45],
  ['Pb', 82, '#575961', 2.02, 1.46],
  ['Bi', 83, '#9e4fb5', 2.07, 1.48],
  ['Po', 84, '#ab5c00', 1.97, 1.4],
  ['At', 85, '#754f45', 2.02, 1.5],
  ['Rn', 86, '#428296', 2.2, 1.5],
  ['Fr', 87, '#420066', 3.48, 2.6],
  ['Ra', 88, '#007d00', 2.83, 2.21],
  ['Ac', 89, '#70abfa', 2.4, 2.15],
  ['Th', 90, '#00baff', 2.4, 2.06],
  ['Pa', 91, '#00a1ff', 2.4, 2.0],
  ['U', 92, '#008fff', 1.86, 1.96],
  ['Np', 93, '#0080ff', 2.4, 1.9],
  ['Pu', 94, '#006bff', 2.4, 1.87],
  ['Am', 95, '#545cf2', 2.4, 1.8],
  ['Cm', 96, '#785ce3', 2.4, 1.69],
];

const build = (): Record<Element, ElementData> => {
  const out = {} as Record<Element, ElementData>;
  for (const [symbol, atomicNumber, srgb, vdw, cov] of ROWS) {
    out[symbol] = {
      atomicNumber,
      symbol,
      cpk: hex(srgb),
      vdwRadius: vdw,
      covalentRadius: cov,
    };
  }
  return out;
};

export const ELEMENTS: Readonly<Record<Element, ElementData>> = build();

export const ELEMENT_SYMBOLS: readonly Element[] = ROWS.map((r) => r[0]);

export const CPK: Readonly<Record<Element, readonly [number, number, number]>> = Object.fromEntries(
  ELEMENT_SYMBOLS.map((s) => [s, ELEMENTS[s].cpk]),
) as Record<Element, readonly [number, number, number]>;

export const VDW_RADII: Readonly<Record<Element, number>> = Object.fromEntries(
  ELEMENT_SYMBOLS.map((s) => [s, ELEMENTS[s].vdwRadius]),
) as Record<Element, number>;

export const COVALENT_RADII: Readonly<Record<Element, number>> = Object.fromEntries(
  ELEMENT_SYMBOLS.map((s) => [s, ELEMENTS[s].covalentRadius]),
) as Record<Element, number>;

/** Fallback used when an atom's element can't be resolved. */
export const UNKNOWN_ELEMENT: ElementData = {
  atomicNumber: 0,
  symbol: 'C',
  cpk: [0.5, 0.5, 0.5],
  vdwRadius: 1.5,
  covalentRadius: 0.75,
};

/**
 * Normalise a raw element token from a PDB/CIF file to a canonical symbol.
 * Returns null if the token can't be matched. Case-insensitive beyond the first letter.
 */
export function normalizeElement(raw: string): Element | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Two-letter: "FE", "Fe", "fe", "fE" → "Fe"
  if (trimmed.length >= 2) {
    const two = (trimmed[0]!.toUpperCase() + trimmed[1]!.toLowerCase()) as Element;
    if (two in ELEMENTS) return two;
  }
  const one = trimmed[0]!.toUpperCase() as Element;
  if (one in ELEMENTS) return one;
  return null;
}
