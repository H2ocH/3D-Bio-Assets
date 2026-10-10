'use client';
/**
 * Entitlement stub. Lives here until B-080 ships the signed JWT path.
 *
 * For MVP:
 *   - Default: free tier (watermark on, no GLB, 1080p max, no MP4).
 *   - `?tier=pro`     → no watermark, 4K PNG, MP4.
 *   - `?tier=business`→ everything incl. GLB.
 *
 * The REAL check lives on the server once the entitlement endpoint lands;
 * this flag only shortcuts to let us build and test the UI end-to-end.
 */

import { useEffect, useState } from 'react';

export type Tier = 'free' | 'pro' | 'business';

export interface Features {
  noWatermark: boolean;
  hiResPng: boolean; // > 1080p
  mp4Export: boolean;
  glbExport: boolean;
  brandPalette: boolean;
}

const FEATURES_BY_TIER: Record<Tier, Features> = {
  free: {
    noWatermark: false,
    hiResPng: false,
    mp4Export: false,
    glbExport: false,
    brandPalette: false,
  },
  pro: {
    noWatermark: true,
    hiResPng: true,
    mp4Export: true,
    glbExport: false,
    brandPalette: false,
  },
  business: {
    noWatermark: true,
    hiResPng: true,
    mp4Export: true,
    glbExport: true,
    brandPalette: true,
  },
};

export function useEntitlement(): { tier: Tier; features: Features } {
  const [tier, setTier] = useState<Tier>('free');
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get('tier');
      if (q === 'pro' || q === 'business' || q === 'free') setTier(q);
    } catch {
      /* ignore */
    }
  }, []);
  return { tier, features: FEATURES_BY_TIER[tier] };
}

export function featuresForTier(tier: Tier): Features {
  return FEATURES_BY_TIER[tier];
}
