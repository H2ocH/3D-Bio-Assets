'use client';
/**
 * Export dialog. E-056.
 *
 * Tabs: PNG | MP4 | GLB. Each tab shows the resolution options available at
 * the user's tier, with locked badges for the ones that aren't. The free
 * tier always sees the whole menu — paywalls are a conversion lever, not a
 * secret.
 */

import { Download, Film, ImageIcon, Loader2, Lock, Package, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { detectEncoder } from './encoderSupport';
import { saveBlob } from './download';
import { useEntitlement, type Features } from './entitlements';
import { exportGlb } from './exportGlb';
import { exportMp4 } from './exportMp4';
import { exportPng } from './exportPng';
import { recordExportEvent } from './telemetry';

type Tab = 'png' | 'mp4' | 'glb';

type PngResolution = { label: string; width: number; height: number; proOnly: boolean };
const PNG_RESOLUTIONS: PngResolution[] = [
  { label: '720p', width: 1280, height: 720, proOnly: false },
  { label: '1080p', width: 1920, height: 1080, proOnly: false },
  { label: '2K', width: 2560, height: 1440, proOnly: true },
  { label: '4K', width: 3840, height: 2160, proOnly: true },
];

type Mp4Resolution = { label: string; width: number; height: number };
const MP4_RESOLUTIONS: Mp4Resolution[] = [
  { label: '720p · 30fps · 8s', width: 1280, height: 720 },
  { label: '1080p · 30fps · 10s', width: 1920, height: 1080 },
];

interface ExportDialogProps {
  disabled?: boolean;
  structureHash?: string | null;
}

export function ExportDialog({ disabled }: ExportDialogProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('png');
  const [busy, setBusy] = useState<null | string>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { tier, features } = useEntitlement();
  const encoder = useMemo(detectEncoder, []);
  const titleId = useId();

  useEffect(() => {
    if (!open) {
      setError(null);
      setSuccess(null);
      setBusy(null);
    }
  }, [open]);

  const runPng = useCallback(
    async (res: PngResolution, transparent: boolean) => {
      setBusy(`Rendering ${res.label}…`);
      setError(null);
      setSuccess(null);
      try {
        const needsWatermark = !features.noWatermark;
        const result = await exportPng({
          width: res.width,
          height: res.height,
          transparent,
          watermark: needsWatermark,
        });
        await saveBlob(result.blob, {
          suggestedName: `luminabio-${res.width}x${res.height}`,
          mimeType: 'image/png',
          description: 'PNG image',
        });
        recordExportEvent({
          kind: 'png',
          width: result.width,
          height: result.height,
          elapsedMs: result.elapsedMs,
          tier,
        });
        setSuccess(`Saved ${res.label} PNG (${Math.round(result.elapsedMs)}ms)`);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(null);
      }
    },
    [features.noWatermark, tier],
  );

  const runMp4 = useCallback(
    async (res: Mp4Resolution) => {
      setBusy(`Encoding MP4…`);
      setError(null);
      setSuccess(null);
      try {
        const result = await exportMp4({
          width: res.width,
          height: res.height,
          seconds: res.height >= 1080 ? 10 : 8,
          fps: 30,
          watermark: !features.noWatermark,
        });
        await saveBlob(result.blob, {
          suggestedName: `luminabio-turntable-${res.width}x${res.height}`,
          mimeType: 'video/mp4',
          description: 'MP4 video',
        });
        recordExportEvent({
          kind: 'mp4',
          width: result.width,
          height: result.height,
          seconds: result.frames / 30,
          fps: 30,
          elapsedMs: result.elapsedMs,
          tier,
        });
        setSuccess(`Saved MP4 (${Math.round(result.elapsedMs / 1000)}s)`);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(null);
      }
    },
    [features.noWatermark, tier],
  );

  const runGlb = useCallback(async () => {
    setBusy('Baking GLB…');
    setError(null);
    setSuccess(null);
    try {
      const result = await exportGlb();
      await saveBlob(result.blob, {
        suggestedName: `luminabio-model`,
        mimeType: 'model/gltf-binary',
        description: 'glTF 3D model',
      });
      recordExportEvent({ kind: 'glb', elapsedMs: result.elapsedMs, tier });
      setSuccess(`Saved GLB (${(result.byteLength / 1024 / 1024).toFixed(1)} MB)`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }, [tier]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={disabled} aria-disabled={disabled}>
          <Download className="size-4" />
          Export
        </Button>
      </DialogTrigger>
      <DialogContent aria-labelledby={titleId} className="max-w-xl">
        <DialogHeader>
          <DialogTitle id={titleId}>Export your render</DialogTitle>
          <DialogDescription>
            Everything is produced locally — your file bytes never cross the network.
          </DialogDescription>
        </DialogHeader>

        <TabBar value={tab} onChange={setTab} features={features} />

        <div className="mt-4 space-y-3">
          {tab === 'png' && <PngPanel features={features} onRun={runPng} />}
          {tab === 'mp4' && (
            <Mp4Panel features={features} encoderReason={encoder.reason} onRun={runMp4} />
          )}
          {tab === 'glb' && <GlbPanel features={features} onRun={runGlb} />}

          {busy && (
            <div className="border-border/60 bg-background/60 text-muted-foreground flex items-center gap-2 rounded-md border p-3 text-xs">
              <Loader2 className="size-3.5 animate-spin" />
              {busy}
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="border-destructive/40 bg-destructive/10 text-destructive rounded-md border p-3 text-xs"
            >
              {error}
            </div>
          )}
          {success && !busy && (
            <div className="border-primary/40 bg-primary/10 text-primary rounded-md border p-3 text-xs">
              {success}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function TabBar({
  value,
  onChange,
  features,
}: {
  value: Tab;
  onChange: (v: Tab) => void;
  features: Features;
}) {
  const tabs: Array<{ id: Tab; label: string; icon: typeof ImageIcon; locked?: boolean }> = [
    { id: 'png', label: 'Image', icon: ImageIcon },
    { id: 'mp4', label: 'Video', icon: Film, locked: !features.mp4Export },
    { id: 'glb', label: '3D model', icon: Package, locked: !features.glbExport },
  ];
  return (
    <div
      role="tablist"
      aria-label="Export format"
      className="border-border/60 bg-background/60 flex gap-1 rounded-md border p-1"
    >
      {tabs.map((t) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={cn(
              'flex flex-1 items-center justify-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors',
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:bg-secondary',
            )}
          >
            <t.icon className="size-3.5" />
            {t.label}
            {t.locked && <Lock className="size-3" />}
          </button>
        );
      })}
    </div>
  );
}

function PngPanel({
  features,
  onRun,
}: {
  features: Features;
  onRun: (res: PngResolution, transparent: boolean) => void;
}) {
  const [transparent, setTransparent] = useState(false);
  return (
    <>
      <ul className="grid gap-1.5">
        {PNG_RESOLUTIONS.map((r) => {
          const locked = r.proOnly && !features.hiResPng;
          return (
            <li key={r.label}>
              <button
                type="button"
                disabled={locked}
                onClick={() => onRun(r, transparent)}
                className={cn(
                  'flex w-full items-center justify-between rounded-md border p-2.5 text-left text-sm transition-colors',
                  locked
                    ? 'border-border/40 bg-background/30 text-muted-foreground cursor-not-allowed'
                    : 'border-border/60 bg-card hover:border-primary/50',
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="font-medium">{r.label}</span>
                  <span className="text-muted-foreground text-xs">
                    {r.width} × {r.height}
                  </span>
                </span>
                {locked ? (
                  <Badge variant="outline" className="gap-1">
                    <Lock className="size-3" />
                    Pro
                  </Badge>
                ) : (
                  <Download className="text-muted-foreground size-3.5" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <label className="text-muted-foreground flex items-center gap-2 pt-1 text-xs">
        <input
          type="checkbox"
          checked={transparent}
          onChange={(e) => setTransparent(e.target.checked)}
          className="accent-primary size-3.5"
        />
        Transparent background (alpha PNG)
      </label>
      {!features.noWatermark && (
        <p className="text-[11px] text-amber-300">
          Free tier adds a corner watermark. Upgrade to Pro to remove.
        </p>
      )}
    </>
  );
}

function Mp4Panel({
  features,
  encoderReason,
  onRun,
}: {
  features: Features;
  encoderReason: string;
  onRun: (res: Mp4Resolution) => void;
}) {
  if (!features.mp4Export) {
    return (
      <div className="border-border/60 bg-background/60 rounded-md border p-4 text-center text-sm">
        <Sparkles className="text-primary mx-auto mb-2 size-5" />
        <p className="font-medium">Looping turntable MP4s are a Pro feature</p>
        <p className="text-muted-foreground mt-1 text-xs">
          Upgrade to export seamless 360° videos ready for Twitter and LinkedIn.
        </p>
      </div>
    );
  }
  const encoderOk = encoderReason.startsWith('Hardware');
  return (
    <>
      {!encoderOk && (
        <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-300">
          {encoderReason}
        </div>
      )}
      <ul className="grid gap-1.5">
        {MP4_RESOLUTIONS.map((r) => (
          <li key={r.label}>
            <button
              type="button"
              disabled={!encoderOk}
              onClick={() => onRun(r)}
              className={cn(
                'flex w-full items-center justify-between rounded-md border p-2.5 text-left text-sm transition-colors',
                encoderOk
                  ? 'border-border/60 bg-card hover:border-primary/50'
                  : 'border-border/40 bg-background/30 text-muted-foreground cursor-not-allowed',
              )}
            >
              <span className="flex items-center gap-2">
                <span className="font-medium">{r.label}</span>
                <span className="text-muted-foreground text-xs">
                  {r.width} × {r.height}
                </span>
              </span>
              <Download className="text-muted-foreground size-3.5" />
            </button>
          </li>
        ))}
      </ul>
      <p className="text-muted-foreground text-[11px]">
        Rendered with your current preset and camera position.
      </p>
    </>
  );
}

function GlbPanel({ features, onRun }: { features: Features; onRun: () => void }) {
  if (!features.glbExport) {
    return (
      <div className="border-border/60 bg-background/60 rounded-md border p-4 text-center text-sm">
        <Package className="text-primary mx-auto mb-2 size-5" />
        <p className="font-medium">GLB exports are a Business feature</p>
        <p className="text-muted-foreground mt-1 text-xs">
          Drop interactive 3D models into your website, Notion, or marketing pages.
        </p>
      </div>
    );
  }
  return (
    <>
      <p className="text-muted-foreground text-sm">
        Exports the current scene as a binary glTF (.glb) using
        <code className="bg-secondary mx-1 rounded px-1">KHR_materials_transmission</code>
        where supported. Post-FX are not baked in.
      </p>
      <Button type="button" onClick={onRun} className="w-full">
        <Download className="size-4" /> Download .glb
      </Button>
    </>
  );
}
