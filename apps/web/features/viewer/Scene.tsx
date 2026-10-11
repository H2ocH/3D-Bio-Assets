'use client';
/**
 * Top-level R3F canvas. R-020.
 *
 * - Linear workflow: ACESFilmicToneMapping is applied inside the composer,
 *   so the renderer stays in NoToneMapping and outputs linear light.
 * - dpr clamped [1, 2]; the AdaptiveQuality controller can nudge it down.
 * - WebGL2 preferred; context-loss is handled by ContextLossGuard (R-031).
 */

import { Canvas, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useMemo } from 'react';
import { ACESFilmicToneMapping, Color, NoToneMapping, SRGBColorSpace } from 'three';
import { AdaptiveQuality } from './AdaptiveQuality';
import { CameraRig } from './CameraRig';
import { ContextLossGuard } from './ContextLossGuard';
import { ViewerEnvironment } from './Environment';
import { ExportBridge } from './ExportBridge';
import { Molecule } from './Molecule';
import { PostFX } from './PostFX';
import { useStudioStore } from '@/features/studio/studioStore';
import type { Preset } from '@luminabio/scene-schema';

// Per-preset backdrop colour used for the 'seamless' backdrop and as a safety
// net while the HDRI streams. Darker-than-you-think values on purpose — the
// vignette + envmap push the center brighter, and mid-grey atoms need a
// darker surround to actually read as the picture's subject.
const SEAMLESS_BG: Record<string, string> = {
  'clinical-clean': '#c9d0da',
  'deep-sea-glowing': '#02050e',
  'frosted-glass': '#d5dae2',
  'microscope-gold': '#1a1309',
  'organic-tissue': '#1a0a0d',
};

function backgroundFor(preset: Preset): string | null {
  if (preset.backdrop === 'transparent') return null;
  if (preset.backdrop === 'seamless') return SEAMLESS_BG[preset.id] ?? '#0b0d12';
  // 'studio' uses the HDRI as background; we still set a safety-net colour so
  // the first frame doesn't flash black before the HDRI resolves.
  return SEAMLESS_BG[preset.id] ?? '#e8ebf0';
}

function SceneBackground({ color }: { color: Color | null }) {
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    // When the HDRI drives the background (studio backdrop with a resolved
    // envmap), DreiEnvironment overwrites scene.background on its own; our
    // colour acts only as the first-frame safety net.
    scene.background = color;
  }, [scene, color]);
  return null;
}

export function Scene() {
  const buffers = useStudioStore((s) => s.buffers);
  const structure = useStudioStore((s) => s.structure);
  const preset = useStudioStore((s) => s.preset);
  const representation = useStudioStore((s) => s.representation);

  const atomCount = buffers?.radii.length ?? 0;
  // Native MSAA on the WebGL context is cheap on modern GPUs and gives sharper
  // atom silhouettes than SMAA. We skip SMAA in PostFX when this is enabled.
  // Note: this is only read at renderer construction, so the choice is sticky
  // for the lifetime of the context — on huge scenes we still rely on it since
  // the alternative (SMAA) is also a cost. Below ~20k atoms it's a clear win.
  const useMsaa = true;

  const bgColor = useMemo(() => {
    const c = backgroundFor(preset);
    return c ? new Color(c) : null;
  }, [preset]);

  return (
    <Canvas
      gl={{
        antialias: useMsaa,
        powerPreference: 'high-performance',
        alpha: preset.backdrop === 'transparent',
        toneMapping: NoToneMapping,
        outputColorSpace: SRGBColorSpace,
      }}
      dpr={[1, 2]}
      style={{ width: '100%', height: '100%' }}
      aria-label="3D molecular viewer. Use mouse or arrow keys to rotate; press R to reset."
      role="application"
      tabIndex={0}
      onCreated={({ gl }) => {
        gl.toneMapping = NoToneMapping;
        void ACESFilmicToneMapping;
      }}
    >
      <SceneBackground color={bgColor} />
      <ContextLossGuard />
      <ExportBridge />
      <AdaptiveQuality />
      <CameraRig structure={structure} />
      <Suspense fallback={null}>
        <ViewerEnvironment preset={preset} />
        {buffers && (
          <Molecule
            buffers={buffers}
            preset={preset}
            representation={representation}
            structure={structure}
          />
        )}
        <PostFX preset={preset} atomCount={atomCount} useMsaa={useMsaa} />
      </Suspense>
    </Canvas>
  );
}
