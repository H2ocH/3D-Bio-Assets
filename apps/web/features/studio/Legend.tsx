'use client';
/**
 * Legend overlay. Shown bottom-right of the viewport.
 *
 * Explains what the viewer is actually showing — chain colours in ribbon mode,
 * the CPK key in ball-stick/element mode. Collapsible via a header click so
 * users can hide it for clean screenshots; preference is per-browser.
 *
 * Kept intentionally terse: a figure legend is a credibility signal, not a
 * place to teach biochemistry.
 */

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useStudioStore } from './studioStore';
import type { ChainSummary } from '@/features/viewer/molecularTypes';

// Mirrors the palette used by Ribbon.tsx — kept in sync by hand because the
// palette is a design choice, not a shared constant. If this ever drifts,
// unify both files behind a single export in molecularTypes.ts.
const CHAIN_HEX = [
  '#66c2a5',
  '#fc8d62',
  '#8da0cb',
  '#e78ac3',
  '#a6d854',
  '#ffd92f',
  '#e5c494',
  '#b3b3b3',
] as const;

// CPK key for ball-stick / element colouring. Not the full periodic table —
// just the atoms a reader needs to tell apart in a protein figure.
const CPK_LEGEND = [
  { label: 'Carbon', hex: '#808080' },
  { label: 'Nitrogen', hex: '#2060f0' },
  { label: 'Oxygen', hex: '#ff0d0d' },
  { label: 'Sulfur', hex: '#ffff30' },
  { label: 'Phosphorus', hex: '#ff8000' },
  { label: 'Hydrogen', hex: '#ffffff' },
] as const;

const KIND_LABEL: Record<ChainSummary['kind'], string> = {
  protein: 'Protein',
  nucleic: 'Nucleic acid',
  ligand: 'Ligand',
  water: 'Water',
  other: 'Other',
};

const LS_KEY = 'luminabio.legend.open';

export function Legend() {
  const representation = useStudioStore((s) => s.representation);
  const chainSummaries = useStudioStore((s) => s.chainSummaries);
  const isDemo = useStudioStore((s) => s.isDemo);

  const [open, setOpen] = useState(true);
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LS_KEY);
      if (stored === '0') setOpen(false);
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    try {
      window.localStorage.setItem(LS_KEY, open ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [open]);

  // Nothing meaningful to show if the structure has no chains at all.
  if (chainSummaries.length === 0) return null;

  const cartoonable = chainSummaries.filter((c) => c.kind === 'protein' || c.kind === 'nucleic');
  const showChainLegend = representation === 'ribbon' && cartoonable.length > 0;

  return (
    <div className="pointer-events-auto absolute bottom-4 right-4 z-10 w-56">
      <div className="border-border/60 bg-card/85 overflow-hidden rounded-md border text-xs shadow-lg backdrop-blur">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="hover:bg-background/40 flex w-full items-center justify-between px-3 py-2 text-left"
          aria-expanded={open}
        >
          <span className="text-muted-foreground text-[11px] font-medium uppercase tracking-wide">
            Legend
          </span>
          <ChevronDown
            className={
              'text-muted-foreground size-3.5 transition-transform ' + (open ? '' : '-rotate-90')
            }
          />
        </button>

        {open && (
          <div className="border-border/50 space-y-3 border-t px-3 pb-3 pt-2">
            <div>
              <div className="text-muted-foreground text-[10px] uppercase tracking-wide">
                Representation
              </div>
              <div className="text-foreground mt-0.5">
                {representation === 'ribbon' ? 'Ribbon · cartoon' : 'Ball & stick'}
                {isDemo && <span className="text-muted-foreground"> · demo</span>}
              </div>
            </div>

            {showChainLegend ? (
              <div>
                <div className="text-muted-foreground text-[10px] uppercase tracking-wide">
                  Chains
                </div>
                <ul className="mt-1 space-y-1">
                  {cartoonable.map((c, i) => (
                    <li key={c.chainId} className="flex items-center gap-2">
                      <span
                        aria-hidden
                        className="size-2.5 rounded-full ring-1 ring-black/20"
                        style={{ backgroundColor: CHAIN_HEX[i % CHAIN_HEX.length] }}
                      />
                      <span className="text-foreground">Chain {c.chainId || '·'}</span>
                      <span className="text-muted-foreground ml-auto">
                        {KIND_LABEL[c.kind]} · {c.residues} res
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div>
                <div className="text-muted-foreground text-[10px] uppercase tracking-wide">
                  Element colours (CPK)
                </div>
                <ul className="mt-1 grid grid-cols-2 gap-x-2 gap-y-1">
                  {CPK_LEGEND.map((e) => (
                    <li key={e.label} className="flex items-center gap-1.5">
                      <span
                        aria-hidden
                        className="size-2.5 rounded-full ring-1 ring-black/20"
                        style={{ backgroundColor: e.hex }}
                      />
                      <span className="text-foreground">{e.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {chainSummaries.some((c) => c.kind !== 'protein' && c.kind !== 'nucleic') && (
              <div className="text-muted-foreground">
                {chainSummaries.filter((c) => c.kind === 'ligand').length > 0 && (
                  <span>· ligands shown in ball-stick</span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
