'use client';
/**
 * The molecule composite. Picks the right representation for the active view
 * mode: ball-and-stick (atoms + bonds), ribbon (C-alpha cartoon), or impostor
 * spheres for very large structures.
 */

import { useMemo } from 'react';
import type { RenderBuffers, Structure } from '@luminabio/pdb-parser';
import type { Preset } from '@luminabio/scene-schema';
import { Atoms } from './Atoms';
import { Bonds } from './Bonds';
import { Impostors } from './Impostors';
import { Ribbon } from './Ribbon';
import { buildMaterial } from './materials';

const IMPOSTOR_THRESHOLD = 150_000;

export type Representation = 'ball-stick' | 'ribbon';

interface MoleculeProps {
  buffers: RenderBuffers;
  preset: Preset;
  /** User-facing representation choice. */
  representation?: Representation;
  /** Perf override for the ball-stick path (auto picks impostor at huge N). */
  mode?: 'auto' | 'instanced' | 'impostor';
  /** Required when `representation === 'ribbon'` (CA trace lives on Structure). */
  structure?: Structure | null;
}

export function Molecule({
  buffers,
  preset,
  representation = 'ball-stick',
  mode = 'auto',
  structure,
}: MoleculeProps) {
  const material = useMemo(() => buildMaterial(preset), [preset]);
  const useImpostors =
    mode === 'impostor' || (mode === 'auto' && buffers.radii.length > IMPOSTOR_THRESHOLD);

  if (representation === 'ribbon' && structure) {
    return <Ribbon structure={structure} preset={preset} />;
  }
  if (useImpostors) return <Impostors buffers={buffers} />;
  return (
    <>
      <Atoms buffers={buffers} material={material} />
      <Bonds buffers={buffers} material={material} />
    </>
  );
}
