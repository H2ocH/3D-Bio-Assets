import { z } from 'zod';

export * from './elements.js';

export const ColorHex = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'expected 6-digit hex colour like #a1b2c3');

export const LightSchema = z.object({
  color: ColorHex,
  intensity: z.number().min(0).max(20),
  position: z.tuple([z.number(), z.number(), z.number()]).optional(),
});

export const PresetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  material: z.object({
    kind: z.enum(['physical', 'toon', 'subsurface', 'impostor']),
    baseColorMode: z.enum(['element', 'chain', 'residue', 'bfactor', 'brand']),
    brandColors: z.array(ColorHex).max(5).optional(),
    roughness: z.number().min(0).max(1),
    metalness: z.number().min(0).max(1),
    clearcoat: z.number().min(0).max(1).default(0),
    transmission: z.number().min(0).max(1).default(0),
    thickness: z.number().min(0).max(10).default(0),
    emissiveIntensity: z.number().min(0).max(5).default(0),
    envMapIntensity: z.number().min(0).max(5).default(1),
  }),
  lighting: z.object({
    hdri: z.string(),
    intensity: z.number().min(0).max(10).default(1),
    rotation: z.number().default(0),
    keyLight: LightSchema.optional(),
    rimLight: LightSchema.optional(),
  }),
  post: z.object({
    bloom: z
      .object({
        intensity: z.number().min(0).max(5),
        threshold: z.number().min(0).max(1),
        smoothing: z.number().min(0).max(1),
      })
      .optional(),
    dof: z
      .object({
        focusDistance: z.number().min(0).max(1),
        focalLength: z.number().min(0).max(1),
        bokehScale: z.number().min(0).max(10),
      })
      .optional(),
    ssao: z.object({ intensity: z.number(), radius: z.number() }).optional(),
    chromaticAberration: z.number().min(0).max(0.01).optional(),
    vignette: z.object({ offset: z.number(), darkness: z.number() }).optional(),
  }),
  backdrop: z.enum(['studio', 'seamless', 'transparent']),
});

export type Preset = z.infer<typeof PresetSchema>;

export const SCENE_SCHEMA_VERSION = '0.0.0';
