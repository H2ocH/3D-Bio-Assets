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
}

export function PostFX({ preset }: PostFXProps) {
  const quality = useQuality();
  // Disable post-FX entirely in safe mode (R-031).
  if (quality === 'safe') return null;

  const p = preset.post;
  const nodes: React.ReactNode[] = [];

  if (p.ssao) {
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

  if (p.dof) {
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
  nodes.push(<SMAA key="smaa" preset={SMAAPreset.HIGH} />);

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

  return (
    <EffectComposer multisampling={0} enableNormalPass={!!p.ssao}>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {nodes as any}
    </EffectComposer>
  );
}
