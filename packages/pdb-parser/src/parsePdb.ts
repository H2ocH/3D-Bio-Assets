/**
 * PDB fixed-column parser (ATOM/HETATM only). D-011.
 *
 * Column spec (1-indexed, inclusive):
 *     7-11   serial
 *    13-16   name
 *       17   altLoc
 *    18-20   resName
 *       22   chainID
 *    23-26   resSeq
 *       27   iCode
 *    31-38   x
 *    39-46   y
 *    47-54   z
 *    55-60   occupancy
 *    61-66   tempFactor
 *    77-78   element
 *       79-80 charge (ignored)
 *
 * CONECT records: cols 7-11, 12-16, 17-21, 22-26, 27-31 (serial numbers).
 */

import { ParserError } from './errors.js';
import { inferElement } from './inferElement.js';
import { HARD_ATOM_LIMIT } from './limits.js';
import { finalize } from './finalize.js';
import type { Atom, ParseOptions, Structure } from './types.js';

const slice = (line: string, start: number, end: number): string =>
  line.length < start ? '' : line.slice(start - 1, Math.min(line.length, end));

const parseFloatOr = (s: string, fallback: number): number => {
  const t = s.trim();
  if (!t) return fallback;
  const n = Number.parseFloat(t);
  return Number.isFinite(n) ? n : fallback;
};

const parseIntOr = (s: string, fallback: number): number => {
  const t = s.trim();
  if (!t) return fallback;
  const n = Number.parseInt(t, 10);
  return Number.isFinite(n) ? n : fallback;
};

export function parsePdb(text: string, opts: ParseOptions = {}): Structure {
  const maxAtoms = opts.maxAtoms ?? HARD_ATOM_LIMIT;
  const atoms: Atom[] = [];
  const warnings: string[] = [];
  const conect: Array<[number, number]> = [];
  let unknownElementCount = 0;

  // Split on \n, keep \r stripped. For a 20 MB file, splitting is fine; the
  // streaming entry point in parse.ts feeds us a single already-collected string.
  const lines = text.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]!;
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
    if (line.length < 6) continue;
    const record = line.slice(0, 6);

    if (record === 'ATOM  ' || record === 'HETATM') {
      if (atoms.length >= maxAtoms) {
        throw new ParserError(
          'AtomCountExceeded',
          `File has more than ${maxAtoms.toLocaleString()} atoms (hard limit).`,
          { limit: maxAtoms },
        );
      }

      const serial = parseIntOr(slice(line, 7, 11), atoms.length + 1);
      const name = slice(line, 13, 16).trim();
      const altLoc = slice(line, 17, 17);
      const resName = slice(line, 18, 20).trim();
      const chainId = slice(line, 22, 22).trim() || 'A';
      const resSeq = parseIntOr(slice(line, 23, 26), 0);
      const iCode = slice(line, 27, 27).trim();
      const x = parseFloatOr(slice(line, 31, 38), NaN);
      const y = parseFloatOr(slice(line, 39, 46), NaN);
      const z = parseFloatOr(slice(line, 47, 54), NaN);
      const occupancy = parseFloatOr(slice(line, 55, 60), 1.0);
      const tempFactor = parseFloatOr(slice(line, 61, 66), 0.0);
      const rawElement = slice(line, 77, 78);

      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        warnings.push(`line ${i + 1}: malformed coordinates, skipping`);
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
        isHetatm: record === 'HETATM',
      });
    } else if (record === 'CONECT') {
      const base = parseIntOr(slice(line, 7, 11), -1);
      if (base < 0) continue;
      for (const [a, b] of [
        [12, 16],
        [17, 21],
        [22, 26],
        [27, 31],
      ] as const) {
        const partner = parseIntOr(slice(line, a, b), -1);
        if (partner > 0 && partner !== base) {
          const lo = Math.min(base, partner);
          const hi = Math.max(base, partner);
          conect.push([lo, hi]);
        }
      }
    } else if (record === 'END   ' || record === 'ENDMDL') {
      // First model only. Multi-model NMR files: ignore anything after the first ENDMDL.
      if (record === 'ENDMDL') break;
    }
  }

  if (unknownElementCount > 0) {
    warnings.push(`${unknownElementCount} atoms skipped due to unresolvable element`);
  }

  return finalize({
    atoms,
    conect,
    warnings,
    source: 'pdb',
    bondsMode: opts.bonds ?? 'auto',
  });
}
