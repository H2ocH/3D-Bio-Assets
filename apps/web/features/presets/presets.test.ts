import { describe, expect, it } from 'vitest';
import { PresetSchema } from '@luminabio/scene-schema';
import { DEFAULT_PRESET_ID, PRESETS, PRESETS_BY_ID, getPreset } from './presets';

describe('presets (R-025)', () => {
  it('ships exactly 5 MVP presets', () => {
    expect(PRESETS).toHaveLength(5);
  });

  it('all presets round-trip through the Zod schema', () => {
    for (const p of PRESETS) {
      const result = PresetSchema.safeParse(p);
      expect(result.success).toBe(true);
    }
  });

  it('IDs are unique and lookup works', () => {
    const ids = new Set(PRESETS.map((p) => p.id));
    expect(ids.size).toBe(PRESETS.length);
    expect(PRESETS_BY_ID[DEFAULT_PRESET_ID]).toBeDefined();
  });

  it('getPreset throws on unknown id', () => {
    expect(() => getPreset('nope')).toThrow();
  });

  it('includes the five canonical ids', () => {
    const expected = [
      'deep-sea-glowing',
      'clinical-clean',
      'microscope-gold',
      'frosted-glass',
      'organic-tissue',
    ];
    for (const id of expected) expect(PRESETS_BY_ID[id]).toBeDefined();
  });
});
