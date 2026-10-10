/**
 * Preset bundle. R-025.
 *
 * All 5 presets ship with the app bundle (not R2) — they're tiny and must
 * version with the code so renders are reproducible across deploys.
 */

import { PresetSchema, type Preset } from '@luminabio/scene-schema';
import clinicalCleanJson from './presets/clinical-clean.json';
import deepSeaGlowingJson from './presets/deep-sea-glowing.json';
import frostedGlassJson from './presets/frosted-glass.json';
import microscopeGoldJson from './presets/microscope-gold.json';
import organicTissueJson from './presets/organic-tissue.json';

const raw = [
  clinicalCleanJson,
  deepSeaGlowingJson,
  frostedGlassJson,
  microscopeGoldJson,
  organicTissueJson,
];

// Parse once at module load. If any preset is malformed we fail hard — this is
// a shipping bug, not a runtime possibility.
const parsed: Preset[] = raw.map((p, i) => {
  const result = PresetSchema.safeParse(p);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(
      `Preset at index ${i} is invalid:\n${issues}\n` +
        'Fix the JSON or the schema in @luminabio/scene-schema.',
    );
  }
  return result.data;
});

/** All built-in presets, ordered for the preset picker (keyboard 1-5). */
export const PRESETS: readonly Preset[] = parsed;

export const PRESETS_BY_ID: Readonly<Record<string, Preset>> = Object.fromEntries(
  parsed.map((p) => [p.id, p]),
);

export const DEFAULT_PRESET_ID = 'clinical-clean';

export function getPreset(id: string): Preset {
  const p = PRESETS_BY_ID[id];
  if (!p) throw new Error(`Unknown preset id: ${id}`);
  return p;
}
