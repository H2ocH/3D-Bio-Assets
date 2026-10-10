'use client';
/**
 * Adaptive quality controller. R-030.
 *
 * Measures `useFrame` delta over a rolling window and steps DPR / detail
 * downward when median frame time exceeds budget. Steps back up after a
 * long stable period. Safe-mode (triggered by R-031) latches at the floor.
 */

import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import { useStudioStore } from '@/features/studio/studioStore';

const WINDOW = 60; // frames
const STABLE_FRAMES = 180;
const BUDGET_MS = 20; // ~50 fps median

type Tier = 0 | 1 | 2 | 3; // 3 = ultra, 2 = high, 1 = medium, 0 = low

const DPR_FOR_TIER: Record<Tier, number> = {
  3: 2.0,
  2: 1.5,
  1: 1.25,
  0: 1.0,
};

export function AdaptiveQuality() {
  const quality = useStudioStore((s) => s.quality);
  const setDpr = useThree((state) => state.setDpr);

  const samples = useRef<number[]>([]);
  const sampleIdx = useRef(0);
  const stableCount = useRef(0);
  const tier = useRef<Tier>(3);

  useFrame((_state, delta) => {
    if (quality !== 'auto') return;
    const ms = delta * 1000;
    samples.current[sampleIdx.current % WINDOW] = ms;
    sampleIdx.current++;
    if (sampleIdx.current < WINDOW) return;

    const sorted = samples.current.slice().sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] ?? 0;

    if (median > BUDGET_MS && tier.current > 0) {
      tier.current = (tier.current - 1) as Tier;
      setDpr(DPR_FOR_TIER[tier.current]);
      stableCount.current = 0;
    } else if (median < BUDGET_MS * 0.7 && tier.current < 3) {
      stableCount.current++;
      if (stableCount.current >= STABLE_FRAMES) {
        tier.current = (tier.current + 1) as Tier;
        setDpr(DPR_FOR_TIER[tier.current]);
        stableCount.current = 0;
      }
    } else {
      stableCount.current = 0;
    }
  });

  return null;
}
