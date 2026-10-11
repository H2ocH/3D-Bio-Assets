'use client';
/**
 * Post-processing pipeline. R-027.
 *
 * Order: SSAO → Bloom → DoF → ToneMapping (ACES) → SMAA → Vignette → Chromatic Aberration.
 * Each stage is driven by the active preset. Stages are only added when the
 * preset specifies them, so a "Clinical Clean" render skips bloom + DoF
 * entirely.
 */

import {
  Bloom,
  ChromaticAberration,
  DepthOfField,
  EffectComposer,
  SMAA,
  SSAO,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { BlendFunction, SMAAPreset, ToneMappingMode } from 'postprocessing';
import { Vector2 } from 'three';
import type { Preset } from '@luminabio/scene-schema';
import { useQuality } from './useQuality';

interface PostFXProps {
  preset: Preset;
  atomCount?: number;
  useMsaa?: boolean;
}

// SSAO + DoF only start paying for themselves once the scene has enough mass
// to produce occlusion/depth cues. Below this threshold they just burn frame
// budget on a 2026-era laptop GPU without changing the picture.
const HEAVY_FX_MIN_ATOMS = 5_000;

export function PostFX({ preset, atomCount = 0, useMsaa = false }: PostFXProps) {
  const quality = useQuality();
  // Disable post-FX entirely in safe mode (R-031).
  if (quality === 'safe') return null;

  const p = preset.post;
  const scenePaysForHeavyFx = atomCount >= HEAVY_FX_MIN_ATOMS;
  const nodes: React.ReactNode[] = [];

  if (p.ssao && scenePaysForHeavyFx) {
    nodes.push(
      <SSAO
        key="ssao"
        intensity={p.ssao.intensity}
        radius={p.ssao.radius}
        samples={16}
        rings={4}
        luminanceInfluence={0.5}
        bias={0.03}
        blendFunction={BlendFunction.MULTIPLY}
        worldDistanceThreshold={1}
        worldDistanceFalloff={0.1}
        worldProximityThreshold={0.4}
        worldProximityFalloff={0.1}
      />,
    );
  }

  if (p.bloom) {
    nodes.push(
      <Bloom
        key="bloom"
        intensity={p.bloom.intensity}
        luminanceThreshold={p.bloom.threshold}
        luminanceSmoothing={p.bloom.smoothing}
        mipmapBlur
      />,
    );
  }

  if (p.dof && scenePaysForHeavyFx) {
    nodes.push(
      <DepthOfField
        key="dof"
        focusDistance={p.dof.focusDistance}
        focalLength={p.dof.focalLength}
        bokehScale={p.dof.bokehScale}
      />,
    );
  }

  nodes.push(<ToneMapping key="tone" mode={ToneMappingMode.ACES_FILMIC} />);
  // Native MSAA (from the renderer) handles AA sharper and cheaper than SMAA
  // when the scene is small enough to afford multisampling.
  if (!useMsaa) {
    nodes.push(<SMAA key="smaa" preset={SMAAPreset.HIGH} />);
  }

  if (p.vignette) {
    nodes.push(
      <Vignette
        key="vignette"
        offset={p.vignette.offset}
        darkness={p.vignette.darkness}
        blendFunction={BlendFunction.NORMAL}
      />,
    );
  }

  if (p.chromaticAberration) {
    nodes.push(
      <ChromaticAberration
        key="ca"
        offset={new Vector2(p.chromaticAberration, p.chromaticAberration)}
        radialModulation={false}
        modulationOffset={0}
      />,
    );
  }

  const needsNormalPass = !!p.ssao && scenePaysForHeavyFx;
  // When using native MSAA on the renderer we don't need the composer's own
  // multisample buffer; otherwise fall back to a 4x composer sample count for
  // large scenes to clean up impostor edges.
  const composerMsaa = useMsaa ? 0 : 4;
  return (
    <EffectComposer multisampling={composerMsaa} enableNormalPass={needsNormalPass}>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {nodes as any}
    </EffectComposer>
  );
}
