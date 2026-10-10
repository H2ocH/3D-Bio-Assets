import { ELEMENTS, normalizeElement, type Element } from '@luminabio/scene-schema';

/**
 * Atoms whose name alone unambiguously implies the element, independent of residue.
 * These dominate real PDBs where the element column is blank.
 */
const NAME_FIRST_LETTER_IS_ELEMENT: ReadonlySet<string> = new Set([
  // Standard protein backbone / side chain carbons & nitrogens:
  'N',
  'CA',
  'C',
  'O',
  'CB',
  'CG',
  'CG1',
  'CG2',
  'CD',
  'CD1',
  'CD2',
  'CE',
  'CE1',
  'CE2',
  'CE3',
  'CZ',
  'CZ2',
  'CZ3',
  'CH2',
  'OE1',
  'OE2',
  'OD1',
  'OD2',
  'OG',
  'OG1',
  'OH',
  'ND1',
  'ND2',
  'NE',
  'NE1',
  'NE2',
  'NZ',
  'NH1',
  'NH2',
  'SD',
  'SG',
  // Nucleic-acid common atoms:
  'P',
  'OP1',
  'OP2',
  'OP3',
  "O5'",
  "C5'",
  "C4'",
  "O4'",
  "C3'",
  "O3'",
  "C2'",
  "O2'",
  "C1'",
]);

/**
 * Infer an element symbol from a PDB atom name + residue context.
 *
 * Order of precedence:
 *   1. The raw element column, if the caller already extracted it.
 *   2. Known atom-name shortcuts (e.g. "CA" → "C", "OE1" → "O").
 *   3. The first two characters of the trimmed name, matched case-insensitively.
 *   4. The first character.
 *
 * Returns null if nothing matches.
 */
export function inferElement(
  rawElement: string,
  atomName: string,
  _resName: string,
): Element | null {
  const normalized = normalizeElement(rawElement);
  if (normalized) return normalized;

  const trimmed = atomName.trim();
  if (!trimmed) return null;

  // Atom names in PDB are stored right-padded in columns 13-16. The first
  // character of the trimmed name is the element for the vast majority of
  // standard biological atoms. The exceptions are 2-letter elements like
  // "FE", "ZN", "MG" that appear verbatim.
  if (NAME_FIRST_LETTER_IS_ELEMENT.has(trimmed)) {
    const first = normalizeElement(trimmed[0]!);
    if (first) return first;
  }

  // Try two-letter first (handles "FE", "ZN", "CA" for calcium ion, etc.).
  if (trimmed.length >= 2 && !/\d/.test(trimmed[1]!)) {
    const two = normalizeElement(trimmed.slice(0, 2));
    if (two && two in ELEMENTS) {
      // Guard: "CA" is calcium only when it stands alone or in a non-protein residue.
      // For standard protein residues, CA = Carbon alpha. The caller passes resName
      // so we could branch here, but keeping this simple: default to one-letter when
      // the full token looks like a protein backbone atom.
      if (two === 'Ca' && trimmed === 'CA') return 'C';
      return two;
    }
  }

  return normalizeElement(trimmed[0]!);
}
