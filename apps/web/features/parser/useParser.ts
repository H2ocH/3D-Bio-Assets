'use client';
/**
 * React hook that wraps the parser Web Worker (D-017).
 *
 * Usage:
 *   const { parseFile, status, progress, structure, error, reset } = useParser();
 *   await parseFile(file);
 *
 * Guarantees:
 *   - Worker is spawned on mount and terminated on unmount (frees memory).
 *   - Multiple concurrent calls are serialised; the latest wins.
 *   - ArrayBuffer is sent as a Transferable so no structured-clone copy happens.
 */

import * as Comlink from 'comlink';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Structure } from '@luminabio/pdb-parser';
import type { ParserWorkerApi } from '@/workers/parser.worker';

export type ParserStatus = 'idle' | 'reading' | 'parsing' | 'done' | 'error';

export interface ParserHookState {
  status: ParserStatus;
  progress: { bytesRead: number; total: number | undefined } | null;
  structure: Structure | null;
  error: Error | null;
  parseFile: (file: File | Blob) => Promise<void>;
  reset: () => void;
}

export function useParser(): ParserHookState {
  const workerRef = useRef<Worker | null>(null);
  const apiRef = useRef<Comlink.Remote<ParserWorkerApi> | null>(null);
  const runIdRef = useRef(0);

  const [status, setStatus] = useState<ParserStatus>('idle');
  const [progress, setProgress] = useState<ParserHookState['progress']>(null);
  const [structure, setStructure] = useState<Structure | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const w = new Worker(new URL('@/workers/parser.worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = w;
    apiRef.current = Comlink.wrap<ParserWorkerApi>(w);
    return () => {
      apiRef.current = null;
      workerRef.current = null;
      w.terminate();
    };
  }, []);

  const reset = useCallback(() => {
    runIdRef.current++;
    setStatus('idle');
    setProgress(null);
    setStructure(null);
    setError(null);
  }, []);

  const parseFile = useCallback(async (file: File | Blob) => {
    if (!apiRef.current) throw new Error('Parser worker not ready');
    const runId = ++runIdRef.current;
    setStatus('reading');
    setError(null);
    setStructure(null);
    setProgress({ bytesRead: 0, total: file.size });

    try {
      const buf = await file.arrayBuffer();
      if (runId !== runIdRef.current) return; // superseded
      setStatus('parsing');
      const onProgress = Comlink.proxy((bytesRead: number, total: number | undefined) => {
        if (runId !== runIdRef.current) return;
        setProgress({ bytesRead, total });
      });
      const result = await apiRef.current.parseFile(Comlink.transfer(buf, [buf]), onProgress);
      if (runId !== runIdRef.current) return;
      setStructure(result);
      setStatus('done');
    } catch (e) {
      if (runId !== runIdRef.current) return;
      setError(e instanceof Error ? e : new Error(String(e)));
      setStatus('error');
    }
  }, []);

  return { status, progress, structure, error, parseFile, reset };
}
