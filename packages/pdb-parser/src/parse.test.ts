import { describe, expect, it } from 'vitest';
import { parse, detectFormat } from './parse.js';
import { PDB_FIXTURES, CIF_FIXTURES } from './fixtures.js';
import { ParserError } from './errors.js';

describe('detectFormat (D-013)', () => {
  it('detects PDB from HEADER record', () => {
    expect(detectFormat(PDB_FIXTURES.FX_DIPEPTIDE)).toBe('pdb');
  });
  it('detects CIF from data_ block', () => {
    expect(detectFormat(CIF_FIXTURES.FX_CIF_MIN)).toBe('cif');
  });
  it('detects CIF through leading comments', () => {
    expect(detectFormat('# a comment\n# another\ndata_x\n')).toBe('cif');
  });
});

describe('parse (streaming, D-013)', () => {
  it('accepts a string', async () => {
    const s = await parse(PDB_FIXTURES.FX_WATER);
    expect(s.atoms).toHaveLength(3);
  });

  it('accepts an ArrayBuffer', async () => {
    const buf = new TextEncoder().encode(PDB_FIXTURES.FX_WATER).buffer;
    const s = await parse(buf);
    expect(s.atoms).toHaveLength(3);
  });

  it('accepts a Uint8Array', async () => {
    const bytes = new TextEncoder().encode(PDB_FIXTURES.FX_WATER);
    const s = await parse(bytes);
    expect(s.atoms).toHaveLength(3);
  });

  it('accepts a ReadableStream and reports progress at least once', async () => {
    const bytes = new TextEncoder().encode(PDB_FIXTURES.FX_DIPEPTIDE);
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        // Chunked to force multiple read iterations
        controller.enqueue(bytes.slice(0, 64));
        controller.enqueue(bytes.slice(64, 180));
        controller.enqueue(bytes.slice(180));
        controller.close();
      },
    });
    let callbacks = 0;
    const s = await parse(stream, {
      onProgress: () => {
        callbacks++;
      },
    });
    expect(s.atoms).toHaveLength(9);
    expect(callbacks).toBeGreaterThanOrEqual(1);
  });

  it('reports total bytes when the input is in memory', async () => {
    const bytes = new TextEncoder().encode(PDB_FIXTURES.FX_WATER);
    const sizes: Array<[number, number | undefined]> = [];
    await parse(bytes, { onProgress: (r, t) => sizes.push([r, t]) });
    expect(sizes.length).toBeGreaterThanOrEqual(1);
    expect(sizes[0]![0]).toBe(bytes.byteLength);
    expect(sizes[0]![1]).toBe(bytes.byteLength);
  });

  it('rejects an empty file with ParserError(EmptyFile)', async () => {
    await expect(parse('')).rejects.toBeInstanceOf(ParserError);
    try {
      await parse('');
    } catch (e) {
      expect((e as ParserError).code).toBe('EmptyFile');
    }
  });
});
