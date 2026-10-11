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
  // Only use HDRI as background for the 'studio' backdrop; 'seamless' uses the
  // scene.background colour set in Scene.tsx so the viewport looks intentional
  // instead of being whatever the HDRI happens to show.
  const useHdriBackground = preset.backdrop === 'studio';
  const intensity = preset.lighting.intensity;

  return (
    <>
      <DreiEnvironment
        preset={hdri}
        environmentIntensity={intensity}
        environmentRotation={[0, preset.lighting.rotation, 0]}
        background={useHdriBackground ? 'only' : false}
        backgroundBlurriness={0.8}
      />
      {/* Three-point rig. Kept strong so (a) impostors (no envmap) still read
          and (b) the molecule is never pitch-black while the HDRI is still
          streaming or if the CDN is blocked. */}
      <ambientLight intensity={0.35 * intensity} />
      <directionalLight position={[6, 8, 4]} intensity={1.1 * intensity} castShadow={false} />
      <directionalLight position={[-6, 2, -4]} intensity={0.55 * intensity} castShadow={false} />
      <directionalLight position={[0, -4, 6]} intensity={0.35 * intensity} castShadow={false} />
    </>
  );
}
