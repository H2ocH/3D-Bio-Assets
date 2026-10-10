/**
 * Parser resilience fuzz. D-018.
 *
 * Property: for any input bytes, the parser either returns a Structure
 * (with warnings for non-fatal garbage) or throws a typed ParserError.
 * It must never throw a bare Error, never return undefined, never hang.
 *
 * Owner: Senior QA Engineer.
 */

import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parsePdb } from './parsePdb.js';
import { parseCif } from './parseCif.js';
import { isParserError } from './errors.js';

const INPUT_SIZE = { minLength: 0, maxLength: 512 };

function assertSafe(exec: () => unknown): void {
  try {
    const result = exec();
    // If the parser returned, it must have returned a Structure with the shape we expect.
    expect(result).toBeDefined();
    expect(typeof result).toBe('object');
    const s = result as { atoms: unknown; bonds: unknown; warnings: unknown };
    expect(Array.isArray(s.atoms) || s.atoms === undefined).toBe(true);
  } catch (e) {
    // The only tolerated throws are typed ParserErrors.
    expect(isParserError(e)).toBe(true);
  }
}

describe('parser resilience (D-018)', () => {
  it('parsePdb never throws untyped on random ASCII bytes', () => {
    fc.assert(
      fc.property(fc.string(INPUT_SIZE), (text) => {
        assertSafe(() => parsePdb(text));
      }),
      { numRuns: 500 },
    );
  });

  it('parsePdb never throws untyped on random byte strings', () => {
    fc.assert(
      fc.property(fc.uint8Array(INPUT_SIZE), (bytes) => {
        const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
        assertSafe(() => parsePdb(text));
      }),
      { numRuns: 500 },
    );
  });

  it('parseCif never throws untyped on random ASCII bytes', () => {
    fc.assert(
      fc.property(fc.string(INPUT_SIZE), (text) => {
        assertSafe(() => parseCif(text));
      }),
      { numRuns: 500 },
    );
  });

  it('parseCif never throws untyped on random byte strings', () => {
    fc.assert(
      fc.property(fc.uint8Array(INPUT_SIZE), (bytes) => {
        const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
        assertSafe(() => parseCif(text));
      }),
      { numRuns: 500 },
    );
  });

  it('parsePdb survives valid ATOM lines padded with random prefixes/suffixes', () => {
    const atomLine =
      'ATOM      1  CA  ALA A   1       0.000   0.000   0.000  1.00  0.00           C';
    fc.assert(
      fc.property(fc.string(INPUT_SIZE), fc.string(INPUT_SIZE), (prefix, suffix) => {
        const text = `${prefix}\n${atomLine}\n${suffix}\nEND\n`;
        assertSafe(() => parsePdb(text));
      }),
      { numRuns: 200 },
    );
  });

  it('parseCif tokenizer survives random quoting', () => {
    const quotes = fc.oneof(fc.constant("'"), fc.constant('"'));
    fc.assert(
      fc.property(
        fc.array(fc.string({ minLength: 0, maxLength: 20 }), { maxLength: 50 }),
        quotes,
        (tokens, q) => {
          const text = ['data_fuzz', 'loop_', '_x', ...tokens.map((t) => `${q}${t}${q}`)].join(
            '\n',
          );
          assertSafe(() => parseCif(text));
        },
      ),
      { numRuns: 300 },
    );
  });
});
