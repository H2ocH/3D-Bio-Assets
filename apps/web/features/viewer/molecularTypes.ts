/**
 * Residue-name tables and per-chain type detection.
 *
 * Kept intentionally small — this is heuristic, not an ontology. The goal is
 * to answer two questions well enough for the UI:
 *   1. "Does this chain have a backbone we can draw as a cartoon?"
 *   2. "What label should I show in the legend for this chain?"
 */

import type { Structure } from '@luminabio/pdb-parser';

export const NUCLEIC_RESIDUES: ReadonlySet<string> = new Set([
  // DNA
  'DA',
  'DT',
  'DG',
  'DC',
  'DU',
  'DI',
  // RNA
  'A',
  'U',
  'G',
  'C',
  'I',
  // Older single-letter PDB forms sometimes appear for RNA too — leave above.
  // Chemically modified bases are many; cover the common ones.
  'PSU', // pseudouridine
  '5MC',
  '7MG',
  'M2G',
]);

export const WATER_RESIDUES: ReadonlySet<string> = new Set(['HOH', 'WAT', 'H2O', 'DOD']);

export type ChainKind = 'protein' | 'nucleic' | 'ligand' | 'water' | 'other';

export interface ChainSummary {
  chainId: string;
  kind: ChainKind;
  residues: number;
  atoms: number;
}

/** Classify every chain in a structure. Cheap enough to run on every load. */
export function summarizeChains(structure: Structure): ChainSummary[] {
  const summaries: ChainSummary[] = [];

  for (const [chainId, range] of structure.chains) {
    let nucleicHits = 0;
    let waterHits = 0;
    let totalRes = 0;
    let hasCa = false;
    let hasP = false;
    let onlyHet = true;

    for (const res of structure.residues) {
      if (res.chainId !== chainId) continue;
      totalRes++;
      const name = res.resName.trim().toUpperCase();
      if (NUCLEIC_RESIDUES.has(name)) nucleicHits++;
      if (WATER_RESIDUES.has(name)) waterHits++;
      for (let i = res.start; i <= res.end; i++) {
        const a = structure.atoms[i]!;
        if (!a.isHetatm) onlyHet = false;
        if (a.name.trim() === 'CA' && a.element === 'C') hasCa = true;
        else if (a.name.trim() === 'P' && a.element === 'P') hasP = true;
      }
    }

    const atoms = range.end - range.start + 1;
    let kind: ChainKind;
    if (totalRes === 0) kind = 'other';
    else if (waterHits / totalRes > 0.8) kind = 'water';
    else if (nucleicHits > 0 && hasP) kind = 'nucleic';
    else if (hasCa && totalRes >= 4) kind = 'protein';
    else if (onlyHet) kind = 'ligand';
    else kind = 'other';

    summaries.push({ chainId, kind, residues: totalRes, atoms });
  }

  return summaries;
}

/** True if any chain has a backbone the Ribbon component can draw. */
export function hasAnyCartoonableChain(summaries: readonly ChainSummary[]): boolean {
  return summaries.some((c) => c.kind === 'protein' || c.kind === 'nucleic');
}
