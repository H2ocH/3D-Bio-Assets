/**
 * Small, hand-crafted PDB/CIF fixtures used by unit tests.
 * Kept inline (not as external .pdb files) so tests are self-contained
 * and reproducible across platforms.
 */

// 1. Water (HOH) — HETATM, element column populated, no CONECT.
export const FX_WATER =
  [
    'HETATM    1  O   HOH A   1      -0.778   0.000   0.000  1.00  0.00           O',
    'HETATM    2  H1  HOH A   1      -0.198   0.760   0.000  1.00  0.00           H',
    'HETATM    3  H2  HOH A   1      -0.198  -0.760   0.000  1.00  0.00           H',
    'END',
  ].join('\n') + '\n';

// 2. Methane (CH4) — HETATM with explicit CONECT bonds.
export const FX_METHANE =
  [
    'HETATM    1  C   CH4 A   1       0.000   0.000   0.000  1.00  0.00           C',
    'HETATM    2 H1   CH4 A   1       0.629   0.629   0.629  1.00  0.00           H',
    'HETATM    3 H2   CH4 A   1      -0.629  -0.629   0.629  1.00  0.00           H',
    'HETATM    4 H3   CH4 A   1      -0.629   0.629  -0.629  1.00  0.00           H',
    'HETATM    5 H4   CH4 A   1       0.629  -0.629  -0.629  1.00  0.00           H',
    'CONECT    1    2    3    4    5',
    'END',
  ].join('\n') + '\n';

// 3. Mini dipeptide (ALA-GLY) backbone — exercises residue grouping and chains.
export const FX_DIPEPTIDE =
  [
    'ATOM      1  N   ALA A   1       0.000   0.000   0.000  1.00  0.00           N',
    'ATOM      2  CA  ALA A   1       1.458   0.000   0.000  1.00  0.00           C',
    'ATOM      3  C   ALA A   1       2.009   1.420   0.000  1.00  0.00           C',
    'ATOM      4  O   ALA A   1       1.251   2.390   0.000  1.00  0.00           O',
    'ATOM      5  CB  ALA A   1       2.009  -0.771  -1.207  1.00  0.00           C',
    'ATOM      6  N   GLY A   2       3.332   1.541   0.000  1.00  0.00           N',
    'ATOM      7  CA  GLY A   2       3.988   2.846   0.000  1.00  0.00           C',
    'ATOM      8  C   GLY A   2       5.504   2.705   0.000  1.00  0.00           C',
    'ATOM      9  O   GLY A   2       6.019   1.586   0.000  1.00  0.00           O',
    'END',
  ].join('\n') + '\n';

// 4. Two chains (A and B), one residue each — exercises chain map.
export const FX_TWO_CHAINS =
  [
    'ATOM      1  N   ALA A   1       0.000   0.000   0.000  1.00  0.00           N',
    'ATOM      2  CA  ALA A   1       1.458   0.000   0.000  1.00  0.00           C',
    'ATOM      3  N   ALA B   1      10.000   0.000   0.000  1.00  0.00           N',
    'ATOM      4  CA  ALA B   1      11.458   0.000   0.000  1.00  0.00           C',
    'END',
  ].join('\n') + '\n';

// 5. Blank element column — parser must infer element from atom name (D-015).
export const FX_BLANK_ELEMENT =
  [
    'ATOM      1  N   ALA A   1       0.000   0.000   0.000  1.00  0.00            ',
    'ATOM      2  CA  ALA A   1       1.458   0.000   0.000  1.00  0.00            ',
    'ATOM      3  C   ALA A   1       2.009   1.420   0.000  1.00  0.00            ',
    'ATOM      4  O   ALA A   1       1.251   2.390   0.000  1.00  0.00            ',
    'END',
  ].join('\n') + '\n';

// 6. Alt-locs — atoms with altLoc 'A' and 'B' for the same residue.
export const FX_ALTLOC =
  [
    'ATOM      1  N  AALA A   1       0.000   0.000   0.000  0.50  0.00           N',
    'ATOM      2  N  BALA A   1       0.100   0.100   0.100  0.50  0.00           N',
    'ATOM      3  CA AALA A   1       1.458   0.000   0.000  0.50  0.00           C',
    'ATOM      4  CA BALA A   1       1.500   0.100   0.100  0.50  0.00           C',
    'END',
  ].join('\n') + '\n';

// 7. Multi-model NMR (first model only used, parser bails at first ENDMDL).
export const FX_MULTIMODEL =
  [
    'MODEL        1',
    'ATOM      1  N   ALA A   1       0.000   0.000   0.000  1.00  0.00           N',
    'ATOM      2  CA  ALA A   1       1.458   0.000   0.000  1.00  0.00           C',
    'ENDMDL',
    'MODEL        2',
    'ATOM      1  N   ALA A   1      10.000   0.000   0.000  1.00  0.00           N',
    'ATOM      2  CA  ALA A   1      11.458   0.000   0.000  1.00  0.00           C',
    'ENDMDL',
    'END',
  ].join('\n') + '\n';

// 8. CRLF line endings and a UTF-8 BOM.
export const FX_CRLF =
  '﻿' +
  [
    'HEADER    TEST',
    'ATOM      1  N   ALA A   1       0.000   0.000   0.000  1.00  0.00           N',
    'ATOM      2  CA  ALA A   1       1.458   0.000   0.000  1.00  0.00           C',
    'END',
  ].join('\r\n') +
  '\r\n';

// 9. Iron hetero-atom (two-letter element in element column).
export const FX_IRON =
  [
    'HETATM    1 FE   HEM A   1       0.000   0.000   0.000  1.00  0.00          FE',
    'HETATM    2  NA  HEM A   1       2.000   0.000   0.000  1.00  0.00           N',
    'HETATM    3  NB  HEM A   1       0.000   2.000   0.000  1.00  0.00           N',
    'HETATM    4  NC  HEM A   1      -2.000   0.000   0.000  1.00  0.00           N',
    'HETATM    5  ND  HEM A   1       0.000  -2.000   0.000  1.00  0.00           N',
    'END',
  ].join('\n') + '\n';

// 10. Garbage mixed in — malformed coord row and unknown record types.
export const FX_WARNINGS =
  [
    'HEADER    JUNKED FILE',
    'REMARK   1  something',
    'ATOM      1  N   ALA A   1       X.XXX   0.000   0.000  1.00  0.00           N',
    'ATOM      2  CA  ALA A   1       1.458   0.000   0.000  1.00  0.00           C',
    'ATOM      3  C   ALA A   1       2.009   1.420   0.000  1.00  0.00           C',
    'END',
  ].join('\n') + '\n';

export const PDB_FIXTURES = {
  FX_WATER,
  FX_METHANE,
  FX_DIPEPTIDE,
  FX_TWO_CHAINS,
  FX_BLANK_ELEMENT,
  FX_ALTLOC,
  FX_MULTIMODEL,
  FX_CRLF,
  FX_IRON,
  FX_WARNINGS,
};

// --- CIF fixtures ---------------------------------------------------------

// A. Minimal single-atom CIF.
export const FX_CIF_MIN = [
  'data_test',
  'loop_',
  '_atom_site.group_PDB',
  '_atom_site.id',
  '_atom_site.type_symbol',
  '_atom_site.label_atom_id',
  '_atom_site.label_comp_id',
  '_atom_site.auth_asym_id',
  '_atom_site.auth_seq_id',
  '_atom_site.Cartn_x',
  '_atom_site.Cartn_y',
  '_atom_site.Cartn_z',
  '_atom_site.occupancy',
  '_atom_site.B_iso_or_equiv',
  'ATOM   1 N  N   ALA A 1 0.000 0.000 0.000 1.00 0.00',
  '',
].join('\n');

// B. Two atoms with alt-loc and insertion-code columns and the extra label_* ids
//    that real PDBe mmCIF files include. Exercises missing-value tokens.
export const FX_CIF_FULL = [
  'data_1abc',
  '#',
  'loop_',
  '_atom_site.group_PDB',
  '_atom_site.id',
  '_atom_site.type_symbol',
  '_atom_site.label_atom_id',
  '_atom_site.label_alt_id',
  '_atom_site.label_comp_id',
  '_atom_site.label_asym_id',
  '_atom_site.label_seq_id',
  '_atom_site.pdbx_PDB_ins_code',
  '_atom_site.Cartn_x',
  '_atom_site.Cartn_y',
  '_atom_site.Cartn_z',
  '_atom_site.occupancy',
  '_atom_site.B_iso_or_equiv',
  '_atom_site.auth_asym_id',
  '_atom_site.auth_seq_id',
  'ATOM   1 N  N   . ALA A 1 ? 0.000 0.000 0.000 1.00 0.00 A 1',
  'ATOM   2 C  CA  . ALA A 1 ? 1.458 0.000 0.000 1.00 0.00 A 1',
  '#',
  '',
].join('\n');

// C. A quoted value with an embedded space (triple-quoted block).
export const FX_CIF_QUOTED = [
  'data_q',
  'loop_',
  '_atom_site.group_PDB',
  '_atom_site.id',
  '_atom_site.type_symbol',
  '_atom_site.label_atom_id',
  '_atom_site.label_comp_id',
  '_atom_site.auth_asym_id',
  '_atom_site.auth_seq_id',
  '_atom_site.Cartn_x',
  '_atom_site.Cartn_y',
  '_atom_site.Cartn_z',
  '_atom_site.occupancy',
  '_atom_site.B_iso_or_equiv',
  "ATOM   1 N  'N'  ALA A 1 0.000 0.000 0.000 1.00 0.00",
  '',
].join('\n');

// D. Multi-datablock — must throw.
export const FX_CIF_MULTIBLOCK = [
  'data_one',
  'loop_',
  '_atom_site.group_PDB',
  '_atom_site.id',
  '_atom_site.type_symbol',
  '_atom_site.label_atom_id',
  '_atom_site.label_comp_id',
  '_atom_site.auth_asym_id',
  '_atom_site.auth_seq_id',
  '_atom_site.Cartn_x',
  '_atom_site.Cartn_y',
  '_atom_site.Cartn_z',
  '_atom_site.occupancy',
  '_atom_site.B_iso_or_equiv',
  'ATOM 1 N N ALA A 1 0.000 0.000 0.000 1.00 0.00',
  'data_two',
  '',
].join('\n');

export const CIF_FIXTURES = {
  FX_CIF_MIN,
  FX_CIF_FULL,
  FX_CIF_QUOTED,
  FX_CIF_MULTIBLOCK,
};
