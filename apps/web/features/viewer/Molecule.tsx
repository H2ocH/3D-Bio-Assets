'use client';
/**
 * The molecule composite: atoms + bonds (or impostors when count is large).
 */

import { useMemo } from 'react';
import type { RenderBuffers } from '@luminabio/pdb-parser';
import type { Preset } from '@luminabio/scene-schema';
import { Atoms } from './Atoms';
import { Bonds } from './Bonds';
import { Impostors } from './Impostors';
import { buildMaterial } from './materials';

const IMPOSTOR_THRESHOLD = 150_000;

interface MoleculeProps {
  buffers: RenderBuffers;
  preset: Preset;
  mode?: 'auto' | 'instanced' | 'impostor';
}

export function Molecule({ buffers, preset, mode = 'auto' }: MoleculeProps) {
  const material = useMemo(() => buildMaterial(preset), [preset]);
  const useImpostors =
    mode === 'impostor' || (mode === 'auto' && buffers.radii.length > IMPOSTOR_THRESHOLD);

  if (useImpostors) return <Impostors buffers={buffers} />;
  return (
    <>
      <Atoms buffers={buffers} material={material} />
      <Bonds buffers={buffers} material={material} />
    </>
  );
}
