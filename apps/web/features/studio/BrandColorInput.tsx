'use client';
/**
 * Brand color input. U-045.
 *
 * Up to 5 hex colours. Gated behind the Business tier flag — when the current
 * entitlement doesn't include `brandPalette`, the picker is shown but inert
 * with an upgrade CTA. For MVP the feature flag is `?brand=1` since the
 * entitlement JWT hook (B-080) hasn't landed yet.
 */

import { useEffect, useId, useState } from 'react';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

interface BrandColorInputProps {
  value: readonly string[];
  onChange: (colors: readonly string[]) => void;
  disabled?: boolean;
  entitled: boolean;
}

export function BrandColorInput({ value, onChange, disabled, entitled }: BrandColorInputProps) {
  const inputId = useId();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  useEffect(() => setInitialized(true), []);

  const add = () => {
    const v = draft.trim();
    if (!HEX_RE.test(v)) {
      setError('Enter a 6-digit hex code, e.g. #a1b2c3');
      return;
    }
    if (value.length >= 5) {
      setError('Up to 5 colours per palette');
      return;
    }
    setError(null);
    setDraft('');
    onChange([...value, v.toLowerCase()]);
  };

  const remove = (i: number) => {
    onChange(value.filter((_, idx) => idx !== i));
  };

  const inert = disabled || !entitled;

  return (
    <section
      aria-labelledby={`${inputId}-label`}
      className={cn('border-border/60 bg-card/40 rounded-md border p-3', inert && 'opacity-80')}
    >
      <div className="mb-2 flex items-center justify-between">
        <span
          id={`${inputId}-label`}
          className="text-muted-foreground text-xs font-medium tracking-wide"
        >
          BRAND PALETTE
        </span>
        {!entitled && (
          <Badge variant="outline" className="gap-1">
            <Lock className="size-3" />
            Business
          </Badge>
        )}
      </div>

      <div className="mb-2 flex flex-wrap gap-1.5">
        {value.length === 0 && (
          <span className="text-muted-foreground text-[11px]">
            Falls back to element colours when empty.
          </span>
        )}
        {value.map((hex, i) => (
          <button
            key={`${hex}-${i}`}
            type="button"
            onClick={() => !inert && remove(i)}
            disabled={inert}
            aria-label={`Remove ${hex}`}
            className="border-border group relative size-7 rounded-md border"
            style={{ backgroundColor: hex }}
          >
            <span className="ring-destructive/0 group-hover:ring-destructive/60 pointer-events-none absolute -inset-px rounded-md ring-0 transition-shadow group-hover:ring-2" />
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          id={inputId}
          type="text"
          inputMode="text"
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          placeholder="#a1b2c3"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
          disabled={inert}
          suppressHydrationWarning
          className="border-input bg-background text-foreground focus-visible:ring-ring h-8 flex-1 rounded-md border px-2 font-mono text-xs focus-visible:outline-none focus-visible:ring-2"
        />
        <Button type="button" size="sm" onClick={add} disabled={inert}>
          Add
        </Button>
      </div>
      {error && initialized && (
        <p role="alert" className="text-destructive mt-2 text-[11px]">
          {error}
        </p>
      )}
    </section>
  );
}
