/// <reference lib="webworker" />
/**
 * PDB/CIF parser Web Worker. D-017.
 *
 * Exposed via Comlink. Always runs off the main thread so parsing a 20 MB
 * file never janks the UI. Progress callbacks are proxied — the caller passes
 * a function, Comlink wraps it so this worker can invoke it transparently.
 */

import * as Comlink from 'comlink';
import { parse, type Structure } from '@luminabio/pdb-parser';

export interface ParserWorkerApi {
  parseFile(
    buffer: ArrayBuffer,
    onProgress?: (bytesRead: number, total: number | undefined) => void,
  ): Promise<Structure>;
}

const api: ParserWorkerApi = {
  async parseFile(buffer, onProgress) {
    // Pass the buffer directly; Comlink handed us a copy or a transfer.
    return parse(new Uint8Array(buffer), onProgress ? { onProgress } : {});
  },
};

Comlink.expose(api);
