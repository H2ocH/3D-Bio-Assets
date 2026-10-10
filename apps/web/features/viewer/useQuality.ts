'use client';
import { useStudioStore } from '@/features/studio/studioStore';
export const useQuality = () => useStudioStore((s) => s.quality);
