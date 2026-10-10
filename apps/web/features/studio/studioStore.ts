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

export type Quality = 'auto' | 'high' | 'ultra' | 'safe';

export interface StudioState {
  structure: Structure | null;
  buffers: RenderBuffers | null;
  presetId: string;
  preset: Preset;
  colorMode: ColorMode;
  brandColors: readonly string[];
  quality: Quality;

  setStructure(s: Structure | null): void;
  setPresetId(id: string): void;
  setColorMode(mode: ColorMode): void;
  setBrandColors(colors: readonly string[]): void;
  setQuality(q: Quality): void;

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

export const useStudioStore = create<StudioState>((set, get) => ({
  structure: null,
  buffers: null,
  presetId: DEFAULT_PRESET_ID,
  preset: getPreset(DEFAULT_PRESET_ID),
  colorMode: 'element',
  brandColors: [],
  quality: 'auto',

  setStructure(s) {
    const { colorMode, brandColors } = get();
    set({ structure: s, buffers: buildBuffers(s, colorMode, brandColors) });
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
