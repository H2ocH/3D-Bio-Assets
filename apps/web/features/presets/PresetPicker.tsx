'use client';
/**
 * Preset picker. U-044.
 *
 * Thumbnails are placeholder gradients derived from each preset's first
 * material/lighting hints. Replace with pre-rendered PNGs under
 * /public/presets/<id>.png in task L-140.
 */

import type { Preset } from '@luminabio/scene-schema';
import { Kbd } from '@/components/ui/kbd';
import { cn } from '@/lib/cn';

interface PresetPickerProps {
  presets: readonly Preset[];
  value: string;
  onChange: (id: string) => void;
}

const GRADIENT_FOR: Record<string, string> = {
  'deep-sea-glowing': 'from-indigo-500/60 via-sky-500/40 to-black',
  'clinical-clean': 'from-slate-200/70 via-slate-400/40 to-slate-700',
  'microscope-gold': 'from-amber-300/80 via-orange-500/50 to-amber-900',
  'frosted-glass': 'from-cyan-200/60 via-blue-300/40 to-slate-700',
  'organic-tissue': 'from-rose-400/70 via-rose-600/40 to-slate-900',
};

export function PresetPicker({ presets, value, onChange }: PresetPickerProps) {
  return (
    <div className="grid gap-2">
      {presets.map((p, i) => {
        const active = p.id === value;
        return (
          <button
            type="button"
            key={p.id}
            onClick={() => onChange(p.id)}
            aria-pressed={active}
            className={cn(
              'group flex items-center gap-3 rounded-md border p-2 text-left transition-colors',
              active
                ? 'border-primary bg-primary/5'
                : 'border-border/60 bg-card hover:border-border',
            )}
          >
            <span
              className={cn(
                'size-10 shrink-0 rounded-md bg-gradient-to-br shadow-inner',
                GRADIENT_FOR[p.id] ?? 'from-slate-500 to-slate-900',
              )}
              aria-hidden
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{p.name}</span>
              <span className="text-muted-foreground block truncate text-[11px]">
                {p.material.kind} · {p.lighting.hdri}
              </span>
            </span>
            <Kbd aria-hidden>{i + 1}</Kbd>
          </button>
        );
      })}
    </div>
  );
}
