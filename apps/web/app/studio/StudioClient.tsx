'use client';
/**
 * Studio shell. U-043.
 *
 * Grid: topbar | (viewport + right rail). On narrow screens the rail
 * collapses below the viewport; `MobileNotice` nudges users to desktop.
 */

import Link from 'next/link';
import { Download, Loader2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useParser } from '@/features/parser/useParser';
import { Dropzone } from '@/features/dropzone/Dropzone';
import { Scene } from '@/features/viewer/Scene';
import { BrandColorInput } from '@/features/studio/BrandColorInput';
import { HelpModal } from '@/features/studio/HelpModal';
import { HUD } from '@/features/studio/HUD';
import { MobileNotice } from '@/features/studio/MobileNotice';
import { PresetPicker } from '@/features/presets/PresetPicker';
import { PRESET_LIST, selectAtomCount, useStudioStore } from '@/features/studio/studioStore';

export function StudioClient() {
  const { status, progress, structure, error, parseFile, reset } = useParser();
  const setStructure = useStudioStore((s) => s.setStructure);
  const setPresetId = useStudioStore((s) => s.setPresetId);
  const setBrandColors = useStudioStore((s) => s.setBrandColors);
  const brandColors = useStudioStore((s) => s.brandColors);
  const presetId = useStudioStore((s) => s.presetId);
  const atomCount = useStudioStore(selectAtomCount);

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
      await parseFile(file);
    },
    [parseFile],
  );

  const working = status === 'reading' || status === 'parsing';

  return (
    <div className="bg-background text-foreground grid h-dvh grid-rows-[auto_1fr]">
      {/* Top bar */}
      <header className="border-border/60 flex h-12 items-center justify-between border-b px-4">
        <div className="flex items-center gap-3">
          <Link href="/" className="text-sm font-semibold tracking-tight">
            LuminaBio
          </Link>
          <span className="text-muted-foreground hidden text-xs sm:inline">
            {structure ? 'Studio' : 'drop a file to begin'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <HelpModal />
          <Button size="sm" disabled={!structure} aria-disabled={!structure}>
            <Download className="size-4" />
            Export
          </Button>
        </div>
      </header>

      {/* Main */}
      <div className="grid min-h-0 grid-cols-1 md:grid-cols-[1fr_320px]">
        {/* Viewport */}
        <main className="relative min-h-0 overflow-hidden">
          <Scene />
          <MobileNotice />
          <HUD />
          <ParserStatus status={status} error={error?.message ?? null} progress={progress} />

          {!structure && !working && (
            <div className="absolute inset-0 grid place-items-center p-6">
              <div className="w-full max-w-md">
                <Dropzone onFile={onFile} />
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
                onClick={reset}
              >
                Dismiss
              </Button>
            </div>
          )}
        </main>

        {/* Right rail */}
        <aside className="border-border/60 bg-card/40 min-h-0 overflow-y-auto border-t p-4 md:border-l md:border-t-0">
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
              <div>Loaded structure</div>
              <div className="text-foreground mt-1 font-mono">
                {atomCount.toLocaleString()} atoms · {structure?.source.toUpperCase()}
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground mt-2 h-7 w-full justify-start px-2 text-xs"
                onClick={reset}
              >
                Open another file…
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
