'use client';
/**
 * Studio state (R-032 wiring + the glue that joins Phase 1 and Phase 2).
 *
 * Why Zustand and not React Context: scene-graph updates must NOT re-render
 * the entire tree. R3F listens via refs; this store is for the HUD only.
 */

import { create } from 'zustand';
import type { ColorMode, RenderBuffers, Structure } from '@luminabio/pdb-parser';
import { toRenderBuffers } from '@luminabio/pdb-parser';
import { DEFAULT_PRESET_ID, PRESETS, PRESETS_BY_ID, getPreset } from '@/features/presets/presets';
import type { Preset } from '@luminabio/scene-schema';
import type { Representation } from '@/features/viewer/Molecule';
import { createDemoStructure } from './demoStructure';
import {
  hasAnyCartoonableChain,
  summarizeChains,
  type ChainSummary,
} from '@/features/viewer/molecularTypes';

export type Quality = 'auto' | 'high' | 'ultra' | 'safe';

export interface StudioState {
  structure: Structure | null;
  buffers: RenderBuffers | null;
  /** True when `structure` is the built-in demo (not a user-dropped file). */
  isDemo: boolean;
  presetId: string;
  preset: Preset;
  colorMode: ColorMode;
  brandColors: readonly string[];
  quality: Quality;
  representation: Representation;
  chainSummaries: readonly ChainSummary[];

  setStructure(s: Structure | null): void;
  setPresetId(id: string): void;
  setColorMode(mode: ColorMode): void;
  setBrandColors(colors: readonly string[]): void;
  setQuality(q: Quality): void;
  setRepresentation(r: Representation): void;
  resetToDemo(): void;

  rebuildBuffers(): void;
}

const buildBuffers = (
  structure: Structure | null,
  colorMode: ColorMode,
  brandColors: readonly string[],
): RenderBuffers | null => {
  if (!structure) return null;
  return toRenderBuffers(structure, { colorMode, brandColors });
};

// Pre-built once at module load; cheap (~400 atoms) and shared across remounts.
const DEMO_STRUCTURE: Structure = createDemoStructure();
const DEMO_BUFFERS: RenderBuffers = toRenderBuffers(DEMO_STRUCTURE, {
  colorMode: 'element',
  brandColors: [],
});
const DEMO_SUMMARIES: readonly ChainSummary[] = summarizeChains(DEMO_STRUCTURE);

export const useStudioStore = create<StudioState>((set, get) => ({
  structure: DEMO_STRUCTURE,
  buffers: DEMO_BUFFERS,
  isDemo: true,
  presetId: DEFAULT_PRESET_ID,
  preset: getPreset(DEFAULT_PRESET_ID),
  colorMode: 'element',
  brandColors: [],
  quality: 'auto',
  representation: 'ribbon',
  chainSummaries: DEMO_SUMMARIES,

  setStructure(s) {
    const { colorMode, brandColors } = get();
    const summaries = s ? summarizeChains(s) : [];
    // Ribbon reads for anything with a cartoonable backbone (protein CA or
    // nucleic P); fall back to ball-stick for ligands / small molecules /
    // mixed junk that has none.
    const representation: Representation = hasAnyCartoonableChain(summaries)
      ? 'ribbon'
      : 'ball-stick';
    set({
      structure: s,
      isDemo: false,
      buffers: buildBuffers(s, colorMode, brandColors),
      representation,
      chainSummaries: summaries,
    });
  },

  resetToDemo() {
    const { colorMode, brandColors } = get();
    set({
      structure: DEMO_STRUCTURE,
      isDemo: true,
      buffers: buildBuffers(DEMO_STRUCTURE, colorMode, brandColors),
      chainSummaries: DEMO_SUMMARIES,
    });
  },

  setPresetId(id) {
    const preset = PRESETS_BY_ID[id];
    if (!preset) return;
    const nextColor = preset.material.baseColorMode;
    set((state) => ({
      presetId: id,
      preset,
      colorMode: nextColor,
      buffers: buildBuffers(state.structure, nextColor, state.brandColors),
    }));
  },

  setColorMode(mode) {
    set((state) => ({
      colorMode: mode,
      buffers: buildBuffers(state.structure, mode, state.brandColors),
    }));
  },

  setBrandColors(colors) {
    set((state) => ({
      brandColors: colors,
      buffers: buildBuffers(state.structure, state.colorMode, colors),
    }));
  },

  setQuality(q) {
    set({ quality: q });
  },

  setRepresentation(r) {
    set({ representation: r });
  },

  rebuildBuffers() {
    set((state) => ({
      buffers: buildBuffers(state.structure, state.colorMode, state.brandColors),
    }));
  },
}));

/** Selector helpers (avoid full-store subscriptions). */
export const selectPreset = (s: StudioState) => s.preset;
export const selectBuffers = (s: StudioState) => s.buffers;
export const selectAtomCount = (s: StudioState) => s.structure?.atoms.length ?? 0;
export const selectQuality = (s: StudioState) => s.quality;
export const PRESET_LIST = PRESETS;
