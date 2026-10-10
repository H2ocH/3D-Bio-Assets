'use client';
/**
 * Top-level R3F canvas. R-020.
 *
 * - Linear workflow: ACESFilmicToneMapping is applied inside the composer,
 *   so the renderer stays in NoToneMapping and outputs linear light.
 * - dpr clamped [1, 2]; the AdaptiveQuality controller can nudge it down.
 * - WebGL2 preferred; context-loss is handled by ContextLossGuard (R-031).
 */

import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { ACESFilmicToneMapping, NoToneMapping, SRGBColorSpace } from 'three';
import { AdaptiveQuality } from './AdaptiveQuality';
import { CameraRig } from './CameraRig';
import { ContextLossGuard } from './ContextLossGuard';
import { ViewerEnvironment } from './Environment';
import { ExportBridge } from './ExportBridge';
import { Molecule } from './Molecule';
import { PostFX } from './PostFX';
import { useStudioStore } from '@/features/studio/studioStore';

export function Scene() {
  const buffers = useStudioStore((s) => s.buffers);
  const structure = useStudioStore((s) => s.structure);
  const preset = useStudioStore((s) => s.preset);

  return (
    <Canvas
      gl={{
        antialias: false,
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
      // Avoid the automatic ACES tone-mapping on the renderer — the composer owns it.
      onCreated={({ gl }) => {
        gl.toneMapping = NoToneMapping;
        // Keep reference used so bundlers don't tree-shake the import.
        void ACESFilmicToneMapping;
      }}
    >
      <ContextLossGuard />
      <ExportBridge />
      <AdaptiveQuality />
      <CameraRig structure={structure} />
      <Suspense fallback={null}>
        <ViewerEnvironment preset={preset} />
        {buffers && <Molecule buffers={buffers} preset={preset} />}
        <PostFX preset={preset} />
      </Suspense>
    </Canvas>
  );
}
