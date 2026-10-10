/**
 * Streaming entry point. D-013.
 *
 * - Accepts `string`, `ArrayBuffer`, `Uint8Array`, or a `ReadableStream<Uint8Array>`.
 * - For streams: decodes chunks via `TextDecoder({ stream: true })` and emits
 *   `onProgress` at least every PROGRESS_CHUNK_BYTES.
 * - Format detection: a line beginning `data_` → CIF; otherwise PDB.
 *   (CIF files sometimes start with comments; we scan the first 2 KB.)
 */

import { ParserError } from './errors.js';
import { PROGRESS_CHUNK_BYTES } from './limits.js';
import { parseCif } from './parseCif.js';
import { parsePdb } from './parsePdb.js';
import type { ParseOptions, Structure } from './types.js';

export type ParseInput = string | ArrayBuffer | Uint8Array | ReadableStream<Uint8Array>;

export async function parse(input: ParseInput, opts: ParseOptions = {}): Promise<Structure> {
  const text = await toText(input, opts);
  if (text.length === 0) {
    throw new ParserError('EmptyFile', 'Empty file: nothing to parse.');
  }
  const kind = detectFormat(text);
  if (kind === 'cif') return parseCif(text, opts);
  return parsePdb(text, opts);
}

export function detectFormat(text: string): 'pdb' | 'cif' {
  const probe = text.slice(0, 2048);
  const lines = probe.split('\n');
  for (const raw of lines) {
    const line = raw.trimStart();
    if (!line || line.startsWith('#')) continue;
    if (line.toLowerCase().startsWith('data_')) return 'cif';
    if (
      line.startsWith('HEADER') ||
      line.startsWith('ATOM  ') ||
      line.startsWith('HETATM') ||
      line.startsWith('MODEL') ||
      line.startsWith('CRYST1') ||
      line.startsWith('REMARK')
    ) {
      return 'pdb';
    }
  }
  // Default: PDB. A random text file will throw NoAtomsFound downstream.
  return 'pdb';
}

async function toText(input: ParseInput, opts: ParseOptions): Promise<string> {
  if (typeof input === 'string') {
    opts.onProgress?.(input.length, input.length);
    return input;
  }
  if (input instanceof Uint8Array) {
    const text = new TextDecoder('utf-8').decode(input);
    opts.onProgress?.(input.byteLength, input.byteLength);
    return text;
  }
  if (input instanceof ArrayBuffer) {
    const text = new TextDecoder('utf-8').decode(input);
    opts.onProgress?.(input.byteLength, input.byteLength);
    return text;
  }
  // ReadableStream<Uint8Array>
  const reader = input.getReader();
  const decoder = new TextDecoder('utf-8');
  let text = '';
  let bytesRead = 0;
  let bytesSinceReport = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bytesRead += value.byteLength;
    bytesSinceReport += value.byteLength;
    text += decoder.decode(value, { stream: true });
    if (opts.onProgress && bytesSinceReport >= PROGRESS_CHUNK_BYTES) {
      opts.onProgress(bytesRead, undefined);
      bytesSinceReport = 0;
    }
  }
  text += decoder.decode();
  opts.onProgress?.(bytesRead, bytesRead);
  return text;
}
