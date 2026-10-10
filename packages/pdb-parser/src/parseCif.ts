/**
 * Minimal mmCIF parser for the `_atom_site` loop. D-012.
 *
 * The STAR grammar is enormous; we handle only the subset biology files use:
 *   - comments beginning with '#'
 *   - data_<block>, loop_
 *   - unquoted / single-quoted / double-quoted / triple-quoted (;...;) values
 *   - '.' and '?' as missing values
 *
 * Rejects multi-datablock files with ParserError('MultipleDataBlocks').
 */

import { ParserError } from './errors.js';
import { inferElement } from './inferElement.js';
import { HARD_ATOM_LIMIT } from './limits.js';
import { finalize } from './finalize.js';
import type { Atom, ParseOptions, Structure } from './types.js';

// Column names we actually consume. Order doesn't matter — we build a map.
const WANTED = [
  'group_PDB', // ATOM / HETATM
  'id', // serial
  'type_symbol', // element
  'label_atom_id', // atom name
  'label_alt_id', // altLoc
  'label_comp_id', // residue name
  'auth_asym_id', // chain id (prefer auth)
  'label_asym_id', // chain id fallback
  'auth_seq_id', // residue sequence (prefer auth)
  'label_seq_id', // residue sequence fallback
  'pdbx_PDB_ins_code', // insertion code
  'Cartn_x',
  'Cartn_y',
  'Cartn_z',
  'occupancy',
  'B_iso_or_equiv',
] as const;

interface Tokenizer {
  tokens: string[];
  index: number;
}

function tokenize(text: string): Tokenizer {
  const tokens: string[] = [];
  const n = text.length;
  let i = 0;
  while (i < n) {
    const ch = text.charCodeAt(i);
    // whitespace
    if (ch === 0x20 || ch === 0x09 || ch === 0x0a || ch === 0x0d) {
      i++;
      continue;
    }
    // comment to end of line
    if (ch === 0x23 /* # */) {
      while (i < n && text.charCodeAt(i) !== 0x0a) i++;
      continue;
    }
    // triple-quoted block (;...;) must start at column 0
    if (ch === 0x3b /* ; */ && (i === 0 || text.charCodeAt(i - 1) === 0x0a)) {
      const start = i + 1;
      let j = start;
      while (j < n) {
        if (text.charCodeAt(j) === 0x0a && text.charCodeAt(j + 1) === 0x3b) {
          tokens.push(text.slice(start, j));
          i = j + 2;
          break;
        }
        j++;
      }
      if (j >= n) {
        // unterminated — treat as EOF, salvage what we have
        tokens.push(text.slice(start, j));
        i = n;
      }
      continue;
    }
    // single or double quoted
    if (ch === 0x27 /* ' */ || ch === 0x22 /* " */) {
      const quote = ch;
      i++;
      const start = i;
      while (i < n) {
        if (text.charCodeAt(i) === quote) {
          const next = text.charCodeAt(i + 1);
          if (next === 0x20 || next === 0x09 || next === 0x0a || next === 0x0d || i + 1 === n) {
            tokens.push(text.slice(start, i));
            i++;
            break;
          }
        }
        i++;
      }
      if (i >= n) tokens.push(text.slice(start));
      continue;
    }
    // bare word
    const start = i;
    while (i < n) {
      const c = text.charCodeAt(i);
      if (c === 0x20 || c === 0x09 || c === 0x0a || c === 0x0d) break;
      i++;
    }
    tokens.push(text.slice(start, i));
  }
  return { tokens, index: 0 };
}

const next = (t: Tokenizer): string | undefined => t.tokens[t.index++];
const peek = (t: Tokenizer): string | undefined => t.tokens[t.index];

const num = (s: string, fallback: number): number => {
  if (!s || s === '.' || s === '?') return fallback;
  const n = Number.parseFloat(s);
  return Number.isFinite(n) ? n : fallback;
};
const intOr = (s: string, fallback: number): number => {
  if (!s || s === '.' || s === '?') return fallback;
  const n = Number.parseInt(s, 10);
  return Number.isFinite(n) ? n : fallback;
};
const str = (s: string): string => (s === '.' || s === '?' ? '' : s);

export function parseCif(text: string, opts: ParseOptions = {}): Structure {
  const maxAtoms = opts.maxAtoms ?? HARD_ATOM_LIMIT;
  const t = tokenize(text);
  const atoms: Atom[] = [];
  const warnings: string[] = [];
  let unknownElementCount = 0;
  let dataBlockCount = 0;

  while (t.index < t.tokens.length) {
    const tok = next(t);
    if (!tok) break;
    const lower = tok.toLowerCase();

    if (lower.startsWith('data_')) {
      dataBlockCount++;
      if (dataBlockCount > 1) {
        throw new ParserError(
          'MultipleDataBlocks',
          'mmCIF files with multiple data blocks are not supported.',
        );
      }
      continue;
    }

    if (lower === 'loop_') {
      // Collect header names
      const headers: string[] = [];
      while (t.index < t.tokens.length && peek(t)?.startsWith('_')) {
        headers.push(next(t)!);
      }
      const isAtomSite = headers.some((h) => h.startsWith('_atom_site.'));
      if (!isAtomSite) {
        // Skip loop body: read until a token looks like a new section (starts with _ or 'data_' or 'loop_')
        skipLoopBody(t, headers.length);
        continue;
      }
      const colIndex = new Map<string, number>();
      headers.forEach((h, i) => {
        const bare = h.replace(/^_atom_site\./, '');
        if ((WANTED as readonly string[]).includes(bare)) colIndex.set(bare, i);
      });
      if (!colIndex.has('Cartn_x') || !colIndex.has('Cartn_y') || !colIndex.has('Cartn_z')) {
        warnings.push('_atom_site loop missing coordinate columns, skipping');
        skipLoopBody(t, headers.length);
        continue;
      }
      const cols = headers.length;
      while (t.index + cols <= t.tokens.length) {
        const peekTok = peek(t);
        if (
          !peekTok ||
          peekTok.startsWith('_') ||
          peekTok.toLowerCase().startsWith('data_') ||
          peekTok.toLowerCase() === 'loop_'
        ) {
          break;
        }
        const row = t.tokens.slice(t.index, t.index + cols);
        t.index += cols;
        if (atoms.length >= maxAtoms) {
          throw new ParserError(
            'AtomCountExceeded',
            `File has more than ${maxAtoms.toLocaleString()} atoms (hard limit).`,
            { limit: maxAtoms },
          );
        }
        const get = (name: string): string => {
          const i = colIndex.get(name);
          return i === undefined ? '' : (row[i] ?? '');
        };
        const groupPdb = get('group_PDB');
        const serial = intOr(get('id'), atoms.length + 1);
        const name = str(get('label_atom_id'));
        const altLoc = str(get('label_alt_id'));
        const resName = str(get('label_comp_id'));
        const chainId = str(get('auth_asym_id')) || str(get('label_asym_id')) || 'A';
        const resSeq = intOr(get('auth_seq_id') || get('label_seq_id'), 0);
        const iCode = str(get('pdbx_PDB_ins_code'));
        const x = num(get('Cartn_x'), NaN);
        const y = num(get('Cartn_y'), NaN);
        const z = num(get('Cartn_z'), NaN);
        const occupancy = num(get('occupancy'), 1.0);
        const tempFactor = num(get('B_iso_or_equiv'), 0.0);
        const rawElement = str(get('type_symbol'));

        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
          warnings.push(`row at token ${t.index}: malformed coordinates, skipping`);
          continue;
        }
        const element = inferElement(rawElement, name, resName);
        if (!element) {
          unknownElementCount++;
          continue;
        }
        atoms.push({
          serial,
          element,
          name,
          altLoc,
          resName,
          chainId,
          resSeq,
          iCode,
          x,
          y,
          z,
          occupancy,
          tempFactor,
          isHetatm: groupPdb === 'HETATM',
        });
      }
    }
  }

  if (unknownElementCount > 0) {
    warnings.push(`${unknownElementCount} atoms skipped due to unresolvable element`);
  }

  return finalize({
    atoms,
    conect: [],
    warnings,
    source: 'cif',
    bondsMode: opts.bonds ?? 'auto',
  });
}

function skipLoopBody(t: Tokenizer, _cols: number): void {
  while (t.index < t.tokens.length) {
    const p = peek(t);
    if (!p) return;
    const lower = p.toLowerCase();
    if (p.startsWith('_') || lower === 'loop_' || lower.startsWith('data_')) return;
    t.index++;
  }
}
