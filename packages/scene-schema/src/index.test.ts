import { describe, expect, it } from 'vitest';
import { ColorHex, PresetSchema, SCENE_SCHEMA_VERSION } from './index.js';

describe('scene-schema', () => {
  it('accepts a valid hex color', () => {
    expect(ColorHex.safeParse('#a1b2c3').success).toBe(true);
  });

  it('rejects a bad hex color', () => {
    expect(ColorHex.safeParse('red').success).toBe(false);
  });

  it('validates a minimal preset', () => {
    const result = PresetSchema.safeParse({
      id: 'clinical-clean',
      name: 'Clinical Clean',
      material: {
        kind: 'physical',
        baseColorMode: 'element',
        roughness: 0.4,
        metalness: 0,
      },
      lighting: { hdri: 'studio_a1b2c3.hdr' },
      post: {},
      backdrop: 'studio',
    });
    expect(result.success).toBe(true);
  });

  it('exports a version string', () => {
    expect(SCENE_SCHEMA_VERSION).toBe('0.0.0');
  });
});
