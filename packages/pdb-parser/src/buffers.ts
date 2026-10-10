/**
 * Structure → RenderBuffers. D-016.
 *
 * Pure function: given a parsed Structure and a colouring strategy, emit the
 * flat typed-array buffers the GPU wants (positions, radii, colors, bonds).
 * The renderer never looks at Atom objects — only these buffers.
 */

import { CPK, VDW_RADII, type Element } from '@luminabio/scene-schema';
import type { Structure } from './types.js';

export type ColorMode = 'element' | 'chain' | 'residue' | 'bfactor' | 'brand';

export interface ToBuffersOptions {
  colorMode?: ColorMode;
  /** For colorMode='brand': HEX colours (#rrggbb) applied in order across chains. */
  brandColors?: readonly string[];
}

export interface RenderBuffers {
  positions: Float32Array; // atoms * 3
  radii: Float32Array; // atoms
  colors: Float32Array; // atoms * 3 (linear RGB)
  bondA: Uint32Array; // bonds
  bondB: Uint32Array; // bonds
}

const srgbToLinear = (c: number): number =>
  c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

const hexToLinear = (hex: string): readonly [number, number, number] => {
  const h = hex.startsWith('#') ? hex.slice(1) : hex;
  const r = parseInt(h.slice(0, 2), 16) / 255;
  const g = parseInt(h.slice(2, 4), 16) / 255;
  const b = parseInt(h.slice(4, 6), 16) / 255;
  return [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)];
};

// Palette for 'chain' colouring (ColorBrewer "Set2") — stored pre-converted to linear space.
const toLinearRgb = (r: number, g: number, b: number): readonly [number, number, number] => [
  srgbToLinear(r),
  srgbToLinear(g),
  srgbToLinear(b),
];
const CHAIN_PALETTE: readonly (readonly [number, number, number])[] = [
  toLinearRgb(0.4, 0.76, 0.65),
  toLinearRgb(0.99, 0.55, 0.38),
  toLinearRgb(0.55, 0.63, 0.8),
  toLinearRgb(0.91, 0.54, 0.76),
  toLinearRgb(0.65, 0.85, 0.33),
  toLinearRgb(1.0, 0.85, 0.18),
  toLinearRgb(0.9, 0.77, 0.58),
  toLinearRgb(0.7, 0.7, 0.7),
];

// Diverging palette for B-factor: blue (low) → white → red (high).
const bfactorColor = (t: number): readonly [number, number, number] => {
  const u = Math.max(0, Math.min(1, t));
  if (u < 0.5) {
    const k = u * 2;
    return [srgbToLinear(k), srgbToLinear(k), srgbToLinear(1)];
  }
  const k = (u - 0.5) * 2;
  return [srgbToLinear(1), srgbToLinear(1 - k), srgbToLinear(1 - k)];
};

export function toRenderBuffers(structure: Structure, opts: ToBuffersOptions = {}): RenderBuffers {
  const { atoms, bonds } = structure;
  const n = atoms.length;
  const positions = new Float32Array(n * 3);
  const radii = new Float32Array(n);
  const colors = new Float32Array(n * 3);

  const chainIds = Array.from(structure.chains.keys());
  const chainIndex = new Map(chainIds.map((id, i) => [id, i]));

  const mode: ColorMode = opts.colorMode ?? 'element';

  // Pre-compute B-factor range for the 'bfactor' mode
  let bMin = Infinity;
  let bMax = -Infinity;
  if (mode === 'bfactor') {
    for (const a of atoms) {
      if (a.tempFactor < bMin) bMin = a.tempFactor;
      if (a.tempFactor > bMax) bMax = a.tempFactor;
    }
    if (bMin === bMax) bMax = bMin + 1; // avoid /0
  }

  const brand = (opts.brandColors ?? []).map(hexToLinear);

  for (let i = 0; i < n; i++) {
    const a = atoms[i]!;
    positions[i * 3] = a.x;
    positions[i * 3 + 1] = a.y;
    positions[i * 3 + 2] = a.z;

    const el = a.element as Element;
    radii[i] = VDW_RADII[el];

    let rgb: readonly [number, number, number];
    switch (mode) {
      case 'chain': {
        const idx = chainIndex.get(a.chainId) ?? 0;
        rgb = CHAIN_PALETTE[idx % CHAIN_PALETTE.length]!;
        break;
      }
      case 'residue': {
        // Simple hash → palette index. Deterministic per residue identity.
        const h = hashString(`${a.chainId}:${a.resSeq}:${a.iCode}`);
        rgb = CHAIN_PALETTE[h % CHAIN_PALETTE.length]!;
        break;
      }
      case 'bfactor': {
        const t = (a.tempFactor - bMin) / (bMax - bMin);
        rgb = bfactorColor(t);
        break;
      }
      case 'brand': {
        if (brand.length === 0) {
          rgb = CPK[el];
        } else {
          const idx = chainIndex.get(a.chainId) ?? 0;
          rgb = brand[idx % brand.length]!;
        }
        break;
      }
      default:
        rgb = CPK[el];
        break;
    }
    colors[i * 3] = rgb[0];
    colors[i * 3 + 1] = rgb[1];
    colors[i * 3 + 2] = rgb[2];
  }

  // Split bonds into two parallel arrays — easier to drive InstancedBufferAttribute.
  const bondCount = bonds.length / 2;
  const bondA = new Uint32Array(bondCount);
  const bondB = new Uint32Array(bondCount);
  for (let k = 0; k < bondCount; k++) {
    bondA[k] = bonds[k * 2]!;
    bondB[k] = bonds[k * 2 + 1]!;
  }

  return { positions, radii, colors, bondA, bondB };
}

function hashString(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
