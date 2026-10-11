'use client';
/**
 * Studio shell. U-043.
 *
 * Grid: topbar | (viewport + right rail). On narrow screens the rail
 * collapses below the viewport; `MobileNotice` nudges users to desktop.
 */

import Link from 'next/link';
import { Loader2, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ExportDialog } from '@/features/export/ExportDialog';
import { useParser } from '@/features/parser/useParser';
import { Dropzone } from '@/features/dropzone/Dropzone';
import { Scene } from '@/features/viewer/Scene';
import { BrandColorInput } from '@/features/studio/BrandColorInput';
import { HelpModal } from '@/features/studio/HelpModal';
import { HUD } from '@/features/studio/HUD';
import { Legend } from '@/features/studio/Legend';
import { MobileNotice } from '@/features/studio/MobileNotice';
import { PresetPicker } from '@/features/presets/PresetPicker';
import { PRESET_LIST, selectAtomCount, useStudioStore } from '@/features/studio/studioStore';

export function StudioClient() {
  const { status, progress, structure, error, parseFile, reset } = useParser();
  const setStructure = useStudioStore((s) => s.setStructure);
  const setPresetId = useStudioStore((s) => s.setPresetId);
  const setBrandColors = useStudioStore((s) => s.setBrandColors);
  const resetToDemo = useStudioStore((s) => s.resetToDemo);
  const brandColors = useStudioStore((s) => s.brandColors);
  const presetId = useStudioStore((s) => s.presetId);
  const representation = useStudioStore((s) => s.representation);
  const setRepresentation = useStudioStore((s) => s.setRepresentation);
  const atomCount = useStudioStore(selectAtomCount);
  const isDemo = useStudioStore((s) => s.isDemo);
  const storeStructure = useStudioStore((s) => s.structure);
  const [uploadOpen, setUploadOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [brandEntitled, setBrandEntitled] = useState(false);
  useEffect(() => {
    // Feature flag until the entitlement JWT (B-080) ships.
    try {
      setBrandEntitled(new URLSearchParams(window.location.search).get('brand') === '1');
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (structure) setStructure(structure);
  }, [structure, setStructure]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTextFocused()) return;
      const n = parseInt(e.key, 10);
      if (!Number.isNaN(n) && n >= 1 && n <= PRESET_LIST.length) {
        setPresetId(PRESET_LIST[n - 1]!.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setPresetId]);

  const onFile = useCallback(
    async (file: File) => {
      setUploadOpen(false);
      await parseFile(file);
    },
    [parseFile],
  );

  const onPickClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const onFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) void onFile(file);
      e.target.value = '';
    },
    [onFile],
  );

  const working = status === 'reading' || status === 'parsing';
  const showingDemo = isDemo && !working;

  return (
    <div className="bg-background text-foreground grid h-dvh grid-rows-[auto_1fr]">
      {/* Top bar */}
      <header className="border-border/60 flex h-12 items-center justify-between border-b px-4">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm font-semibold tracking-tight">
            LuminaBio
          </Link>
          <span className="text-muted-foreground hidden text-xs sm:inline">
            {showingDemo ? 'demo helix · drop a .pdb to use yours' : 'Studio'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <HelpModal />
          <ExportDialog disabled={!storeStructure} />
        </div>
      </header>

      {/* Main */}
      <div className="grid min-h-0 grid-cols-1 md:grid-cols-[1fr_320px]">
        {/* Viewport */}
        <main className="relative min-h-0 overflow-hidden">
          <Scene />
          <MobileNotice />
          <HUD />
          <Legend />
          <ParserStatus status={status} error={error?.message ?? null} progress={progress} />

          {/* Hidden file input used by the compact upload affordances. */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdb,.cif,.ent"
            className="sr-only"
            onChange={onFileInput}
          />

          {/* Compact corner upload card when showing the demo. Pops into the
              full dropzone when the user wants to drag-and-drop. */}
          {showingDemo && !uploadOpen && (
            <div className="absolute bottom-4 left-4 flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                className="bg-card/80 backdrop-blur"
                onClick={onPickClick}
              >
                <Upload className="mr-2 size-3.5" />
                Open your molecule
              </Button>
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground text-xs underline-offset-2 hover:underline"
                onClick={() => setUploadOpen(true)}
              >
                or drag & drop
              </button>
            </div>
          )}

          {showingDemo && uploadOpen && (
            <div className="absolute inset-0 z-10 grid place-items-center bg-black/40 p-6 backdrop-blur-sm">
              <div className="relative w-full max-w-md">
                <Dropzone onFile={onFile} />
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground absolute -top-2 right-0 text-xs"
                  onClick={() => setUploadOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="border-destructive/40 bg-destructive/10 text-destructive absolute right-4 top-4 max-w-sm rounded-md border px-3 py-2 text-xs"
            >
              <div className="font-medium">Couldn&apos;t open that file</div>
              <div className="text-destructive/90 mt-1">{error.message}</div>
              <Button
                size="sm"
                variant="outline"
                className="border-destructive/40 text-destructive hover:bg-destructive/20 mt-2"
                onClick={() => {
                  reset();
                  resetToDemo();
                }}
              >
                Dismiss
              </Button>
            </div>
          )}
        </main>

        {/* Right rail */}
        <aside className="border-border/60 bg-card/40 min-h-0 overflow-y-auto border-t p-4 md:border-l md:border-t-0">
          <h2 className="text-muted-foreground mb-3 text-xs font-medium tracking-wide">
            REPRESENTATION
          </h2>
          <div
            role="radiogroup"
            aria-label="Molecular representation"
            className="border-border/60 bg-background/60 mb-6 inline-flex w-full rounded-md border p-0.5 text-xs"
          >
            {(
              [
                { id: 'ribbon', label: 'Ribbon' },
                { id: 'ball-stick', label: 'Ball & stick' },
              ] as const
            ).map((opt) => {
              const active = representation === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setRepresentation(opt.id)}
                  className={
                    'flex-1 rounded px-2 py-1.5 transition-colors ' +
                    (active
                      ? 'bg-primary text-primary-foreground font-medium'
                      : 'text-muted-foreground hover:text-foreground')
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <h2 className="text-muted-foreground mb-3 text-xs font-medium tracking-wide">PRESETS</h2>
          <PresetPicker presets={PRESET_LIST} value={presetId} onChange={setPresetId} />

          <div className="mt-6">
            <BrandColorInput
              value={brandColors}
              onChange={setBrandColors}
              entitled={brandEntitled}
            />
          </div>

          {atomCount > 0 && (
            <div className="border-border/60 bg-background/60 text-muted-foreground mt-6 rounded-md border p-3 text-xs">
              <div>{isDemo ? 'Demo structure' : 'Loaded structure'}</div>
              <div className="text-foreground mt-1 font-mono">
                {atomCount.toLocaleString()} atoms
                {isDemo ? ' · α-helix' : ` · ${storeStructure?.source.toUpperCase()}`}
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground mt-2 h-7 w-full justify-start px-2 text-xs"
                onClick={() => {
                  reset();
                  if (!isDemo) resetToDemo();
                  else onPickClick();
                }}
              >
                {isDemo ? 'Open your file…' : 'Open another file…'}
              </Button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function ParserStatus({
  status,
  error,
  progress,
}: {
  status: ReturnType<typeof useParser>['status'];
  error: string | null;
  progress: ReturnType<typeof useParser>['progress'];
}) {
  if (status !== 'reading' && status !== 'parsing') return null;
  const pct =
    progress && progress.total ? Math.round((progress.bytesRead / progress.total) * 100) : null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="border-border/60 bg-card/90 text-muted-foreground absolute left-1/2 top-20 -translate-x-1/2 rounded-md border px-3 py-2 text-xs shadow-lg backdrop-blur"
    >
      <span className="flex items-center gap-2">
        <Loader2 className="size-3.5 animate-spin" />
        {status === 'reading' ? 'Reading…' : 'Parsing…'}
        {pct !== null && <span className="text-foreground font-mono">{pct}%</span>}
      </span>
      {error && <span className="text-destructive mt-1 block">{error}</span>}
    </div>
  );
}

function isTextFocused(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || (el as HTMLElement).isContentEditable;
}
