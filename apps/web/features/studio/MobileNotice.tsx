'use client';
/**
 * Mobile notice. U-048.
 *
 * Studio is a desktop-first tool — the preset tweaking, export modal, and
 * post-FX stack are not optimised for small screens or touch. We render the
 * viewport anyway (so shared links show something), but overlay a dismissible
 * notice telling touch users to come back on desktop.
 */

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

const DISMISS_KEY = 'luminabio.mobileNoticeDismissed';

export function MobileNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(DISMISS_KEY) === '1') return;
    } catch {
      /* storage blocked — show anyway */
    }
    const coarse = window.matchMedia('(hover: none), (pointer: coarse)').matches;
    const narrow = window.innerWidth < 720;
    if (coarse || narrow) setVisible(true);
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  return (
    <div
      role="status"
      className="border-border/60 bg-card/90 pointer-events-auto absolute inset-x-4 bottom-4 z-10 rounded-lg border p-4 shadow-lg backdrop-blur md:hidden"
    >
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <p className="text-sm font-medium">Studio works best on desktop</p>
          <p className="text-muted-foreground mt-1 text-xs">
            You can still rotate the viewer, but tweaking presets, exporting and the HUD are tuned
            for mouse + keyboard.
          </p>
          <Button size="sm" variant="outline" className="mt-3" onClick={dismiss}>
            Got it
          </Button>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Dismiss"
          className="text-muted-foreground hover:bg-secondary rounded-md p-1"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
