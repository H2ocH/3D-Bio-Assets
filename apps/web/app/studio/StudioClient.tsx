'use client';
/**
 * Studio shell: dropzone + preset picker + R3F scene.
 * Full UI (shadcn/ui, HUD, export modal) lands in Phase 3 (U-040 → U-048).
 */

import { useCallback, useEffect } from 'react';
import { useParser } from '@/features/parser/useParser';
import { Scene } from '@/features/viewer/Scene';
import { PRESET_LIST, selectAtomCount, useStudioStore } from '@/features/studio/studioStore';

export function StudioClient() {
  const { status, progress, structure, error, parseFile } = useParser();
  const setStructure = useStudioStore((s) => s.setStructure);
  const setPresetId = useStudioStore((s) => s.setPresetId);
  const presetId = useStudioStore((s) => s.presetId);
  const atomCount = useStudioStore(selectAtomCount);

  useEffect(() => {
    if (structure) setStructure(structure);
  }, [structure, setStructure]);

  // Keyboard shortcuts 1–5 → preset.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTextFocused()) return;
      const idx = parseInt(e.key, 10);
      if (!Number.isNaN(idx) && idx >= 1 && idx <= PRESET_LIST.length) {
        setPresetId(PRESET_LIST[idx - 1]!.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setPresetId]);

  const onFile = useCallback(
    async (file: File) => {
      await parseFile(file);
    },
    [parseFile],
  );

  const onDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) await onFile(file);
    },
    [onFile],
  );

  return (
    <div className="studio">
      <div className="viewport" onDrop={onDrop} onDragOver={(e) => e.preventDefault()}>
        <Scene />
        {!structure && status === 'idle' && (
          <div className="dropHint">
            <p>
              Drag &amp; drop a <code>.pdb</code> or <code>.cif</code> file here
            </p>
            <label className="cta">
              <input
                type="file"
                accept=".pdb,.cif,.ent"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onFile(f);
                }}
              />
              or pick a file
            </label>
          </div>
        )}
        {(status === 'reading' || status === 'parsing') && (
          <div className="status">
            {status === 'reading' ? 'Reading…' : 'Parsing…'}
            {progress && progress.total && (
              <span> {Math.round((progress.bytesRead / progress.total) * 100)}%</span>
            )}
          </div>
        )}
        {error && <div className="status error">Error: {error.message}</div>}
      </div>
      <aside className="rail">
        <h2>Presets</h2>
        <ul>
          {PRESET_LIST.map((p, i) => (
            <li key={p.id}>
              <button
                className={p.id === presetId ? 'active' : ''}
                onClick={() => setPresetId(p.id)}
                aria-pressed={p.id === presetId}
              >
                <span className="key">{i + 1}</span>
                {p.name}
              </button>
            </li>
          ))}
        </ul>
        {atomCount > 0 && (
          <p className="count">
            {atomCount.toLocaleString()} atom{atomCount === 1 ? '' : 's'}
          </p>
        )}
      </aside>
    </div>
  );
}

function isTextFocused(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || (el as HTMLElement).isContentEditable;
}
