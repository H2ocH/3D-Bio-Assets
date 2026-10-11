'use client';
/**
 * HUD overlay. U-046.
 *
 * - Top-left: atom count + warnings icon (opens a popover list).
 * - Toggle `?debug=1` to show the FPS/draw-calls overlay (FpsOverlay).
 */

import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { selectAtomCount, useStudioStore } from './studioStore';

export function HUD() {
  const atomCount = useStudioStore(selectAtomCount);
  const warnings = useStudioStore((s) => s.structure?.warnings ?? []);
  const isDemo = useStudioStore((s) => s.isDemo);

  const [debug, setDebug] = useState(false);
  useEffect(() => {
    try {
      setDebug(new URLSearchParams(window.location.search).get('debug') === '1');
    } catch {
      /* ignore */
    }
  }, []);

  if (atomCount === 0) return null;

  return (
    <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2">
      <Badge variant="secondary" className="pointer-events-auto">
        {isDemo ? 'demo · ' : ''}
        {atomCount.toLocaleString()} atom{atomCount === 1 ? '' : 's'}
      </Badge>
      {warnings.length > 0 && <WarningsPopover warnings={warnings} />}
      {debug && <DebugBadge />}
    </div>
  );
}

function WarningsPopover({ warnings }: { warnings: readonly string[] }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-300 ring-1 ring-amber-500/40 transition-colors hover:bg-amber-500/25"
        >
          <AlertTriangle className="size-3" />
          {warnings.length} warning{warnings.length === 1 ? '' : 's'}
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Parser warnings</DialogTitle>
          <DialogDescription>
            The file parsed, but some records didn't match the expected format.
          </DialogDescription>
        </DialogHeader>
        <ul className="border-border/60 bg-background/50 max-h-[50vh] space-y-2 overflow-auto rounded-md border p-3 text-xs">
          {warnings.map((w, i) => (
            <li key={i} className="text-muted-foreground font-mono">
              {w}
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function DebugBadge() {
  // Expose a lightweight FPS counter — not perfectly accurate, but good enough
  // to spot drops. Full version lives in FpsOverlay.
  const [fps, setFps] = useState(0);
  useEffect(() => {
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const tick = () => {
      frames++;
      const now = performance.now();
      if (now - last >= 500) {
        setFps(Math.round((frames * 1000) / (now - last)));
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <Badge variant="outline" className="pointer-events-auto font-mono">
      {fps} fps
    </Badge>
  );
}
