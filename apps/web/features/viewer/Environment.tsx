'use client';
/**
 * HDRI environment + fallback studio lights. R-023.
 *
 * We ship with drei built-in presets instead of custom HDRIs on R2 for now;
 * swap `preset={...}` for `files={...}` once the R2 bucket is live (task O-093).
 * The drei <Environment /> wrapper handles KTX2 transcoding and PMREM baking
 * for us, with a Suspense fallback.
 */

import { Environment as DreiEnvironment } from '@react-three/drei';
import type { Preset } from '@luminabio/scene-schema';
import type { ComponentProps } from 'react';

type DreiPreset = NonNullable<ComponentProps<typeof DreiEnvironment>['preset']>;

const HDRI_MAP: Record<string, DreiPreset> = {
  studio: 'studio',
  warehouse: 'warehouse',
  sunset: 'sunset',
  night: 'night',
  city: 'city',
  park: 'park',
  dawn: 'dawn',
  forest: 'forest',
  apartment: 'apartment',
  lobby: 'lobby',
};

export function ViewerEnvironment({ preset }: { preset: Preset }) {
  const hdri = HDRI_MAP[preset.lighting.hdri] ?? 'studio';
  const background = preset.backdrop === 'transparent' ? false : true;

  return (
    <>
      <DreiEnvironment
        preset={hdri}
        environmentIntensity={preset.lighting.intensity}
        environmentRotation={[0, preset.lighting.rotation, 0]}
        background={background === true ? 'only' : false}
        backgroundBlurriness={0.6}
      />
      {/* Belt-and-braces key / rim lights so impostors (no envmap) still read.  */}
      <directionalLight
        position={[6, 8, 4]}
        intensity={0.6 * preset.lighting.intensity}
        castShadow={false}
      />
      <directionalLight
        position={[-6, 2, -4]}
        intensity={0.25 * preset.lighting.intensity}
        castShadow={false}
      />
    </>
  );
}
