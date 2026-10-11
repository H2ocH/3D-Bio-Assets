'use client';
/**
 * Landing-page hero viewer: a slow turntable of the demo helix.
 *
 * Reuses the Studio's Molecule + materials so what people see on the landing
 * page is the exact same render they get in the app — no "stock photo" bait
 * and switch. Kept lean on purpose: no post-FX, lower DPR cap, single-light
 * rig so the landing stays Lighthouse-friendly.
 */

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, PerspectiveCamera } from '@react-three/drei';
import { Suspense, useMemo, useRef } from 'react';
import { Color, Group, NoToneMapping, SRGBColorSpace } from 'three';
import { Molecule } from '@/features/viewer/Molecule';
import { createDemoStructure } from './demoStructure';
import { toRenderBuffers } from '@luminabio/pdb-parser';
import { getPreset } from '@/features/presets/presets';

// Build once at module load — same cost as the Studio's demo and shared.
const HERO_STRUCTURE = createDemoStructure();
const HERO_BUFFERS = toRenderBuffers(HERO_STRUCTURE, {
  colorMode: 'element',
  brandColors: [],
});
// Deep Sea Glowing shows off the new emissive tint and reads well against the
// landing's dark theme. Swap to another preset id if the brand changes.
const HERO_PRESET_ID = 'deep-sea-glowing';

function Turntable({ children }: { children: React.ReactNode }) {
  const groupRef = useRef<Group>(null);
  useFrame((_s, delta) => {
    const g = groupRef.current;
    if (!g) return;
    g.rotation.y += delta * 0.35;
  });
  return <group ref={groupRef}>{children}</group>;
}

function BgColor({ hex }: { hex: string }) {
  const scene = useThree((s) => s.scene);
  const col = useMemo(() => new Color(hex), [hex]);
  scene.background = col;
  return null;
}

export function HeroViewer() {
  const preset = useMemo(() => getPreset(HERO_PRESET_ID), []);

  return (
    <Canvas
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
        toneMapping: NoToneMapping,
        outputColorSpace: SRGBColorSpace,
      }}
      dpr={[1, 1.5]}
      style={{ width: '100%', height: '100%' }}
      aria-hidden
      onCreated={({ gl }) => {
        gl.toneMapping = NoToneMapping;
      }}
    >
      <BgColor hex="#02050e" />
      <PerspectiveCamera makeDefault fov={24} near={0.1} far={1000} position={[0, 0, 70]} />
      <ambientLight intensity={0.4} />
      <directionalLight position={[6, 8, 4]} intensity={1.0} />
      <directionalLight position={[-6, 2, -4]} intensity={0.5} />
      <Suspense fallback={null}>
        <Environment preset="night" environmentIntensity={0.9} background={false} />
        <Turntable>
          <Molecule
            buffers={HERO_BUFFERS}
            preset={preset}
            representation="ribbon"
            structure={HERO_STRUCTURE}
          />
        </Turntable>
      </Suspense>
    </Canvas>
  );
}
