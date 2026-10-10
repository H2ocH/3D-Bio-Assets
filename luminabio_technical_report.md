# LuminaBio — Full Technical Engineering Report (A → Z)

> **Audience:** Engineering leads, senior full-stack / data / SaaS / software engineers who will build or operate LuminaBio.
> **Scope:** Everything technical: architecture, data pipeline, 3D rendering, shaders, exports, SaaS platform, infra, security, testing, observability, performance, scaling, DevOps.
> **Non-goals:** Marketing copy, pricing psychology, visual branding (covered in the blueprint).

---

## 0. Report Conventions

- **FE** = Frontend. **BE** = Backend. **R3F** = React Three Fiber. **TS** = TypeScript.
- **PDB** = Protein Data Bank text format. **mmCIF/CIF** = macromolecular Crystallographic Information File.
- **GLB/GLTF** = Khronos binary/JSON 3D asset format.
- **HDRI** = High Dynamic Range Image, used as environment lighting.
- **PBR** = Physically Based Rendering.
- **MVP** targets 2026 evergreen browsers (Chrome/Edge/Firefox/Safari ≥ last 2 major).
- Code snippets are illustrative TypeScript / GLSL. Replace with your lint/format conventions.

---

## 1. System Overview

LuminaBio is a **client-heavy SaaS**. The “product” — parsing, rendering, exporting molecular visuals — runs entirely in the browser (WebGL/WebGL2, optional WebGPU). The server exists only to:

1. Authenticate users.
2. Store subscription state (Stripe → DB).
3. Serve static assets (HDRIs, presets, example PDBs).
4. Gate paid features via signed entitlement tokens.
5. Host CDN-distributed WASM/worker modules.

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser (Client)                     │
│                                                             │
│  ┌──────────┐  ┌─────────────┐  ┌───────────────────────┐  │
│  │  React   │─▶│  R3F Scene  │─▶│  WebGL / WebGPU GPU   │  │
│  │   UI     │  │  Graph      │  │  Shaders / Post-FX    │  │
│  └────┬─────┘  └──────┬──────┘  └──────────┬────────────┘  │
│       │               │                    │               │
│       ▼               ▼                    ▼               │
│  ┌──────────┐  ┌─────────────┐  ┌───────────────────────┐  │
│  │ Dropzone │  │ Web Worker: │  │ Exporter: PNG / MP4 / │  │
│  │ (File)   │  │ PDB Parser  │  │ GLB  (OffscreenCanvas)│  │
│  └──────────┘  └─────────────┘  └───────────────────────┘  │
│                                                             │
│   State: Zustand   •  Routing: Next.js  •  i18n: next-intl  │
└───────────────┬─────────────────────────────────────────────┘
                │ HTTPS (JSON, JWT)
                ▼
┌─────────────────────────────────────────────────────────────┐
│                       Edge / Backend                        │
│                                                             │
│  Vercel Edge Functions ─ Auth proxy, entitlement issuance   │
│  Supabase (Postgres + Auth + Row Level Security)            │
│  Stripe (Billing, webhooks) ──▶ Supabase.subscriptions      │
│  R2 / S3 (static HDRI pack, presets, docs)  ─ cached via CDN│
│  Sentry (errors) • PostHog (product analytics)              │
└─────────────────────────────────────────────────────────────┘
```

**Key invariant:** no PDB bytes ever leave the browser. The network boundary is crossed by: auth tokens, Stripe calls, telemetry (anonymized), and asset fetches (HDRIs, presets).

---

## 2. Technology Stack (Pinned)

| Layer           | Choice                                                       | Why                                                       |
| --------------- | ------------------------------------------------------------ | --------------------------------------------------------- |
| Language        | TypeScript 5.x (strict)                                      | Type safety for scene graph and parser invariants         |
| App Framework   | Next.js 14+ (App Router)                                     | SSR landing + CSR app routes, image optim, Edge Functions |
| 3D              | three.js 0.160+, @react-three/fiber, @react-three/drei       | De-facto standard, large ecosystem                        |
| Post-FX         | @react-three/postprocessing (pmndrs)                         | Bloom, DoF, SSAO, SMAA, tone mapping                      |
| State           | Zustand + Immer                                              | Lightweight, no Context thrash on frame updates           |
| UI kit          | shadcn/ui + Tailwind CSS                                     | Fast to assemble, dark-mode first                         |
| Forms           | React Hook Form + Zod                                        | Typed form validation                                     |
| Auth / DB       | Supabase (Postgres + Auth)                                   | SQL + RLS + magic links + OAuth                           |
| Payments        | Stripe Checkout + Billing Portal + Webhooks                  | Lowest-friction SaaS billing                              |
| Workers         | Web Workers via Comlink                                      | Keep main thread 60 fps while parsing/encoding            |
| Encoding        | WebCodecs (VideoEncoder) + mp4-muxer (fallback: ffmpeg.wasm) | Hardware MP4 encode on modern browsers                    |
| Image export    | OffscreenCanvas + canvas.toBlob                              | 4K/8K export without blocking UI                          |
| GLB export      | three/examples/jsm/exporters/GLTFExporter                    | Standard export; test with Khronos glTF-Validator         |
| Hosting         | Vercel (edge + static)                                       | Zero-config Next.js                                       |
| Object Store    | Cloudflare R2 (HDRI, presets)                                | Egress-free CDN                                           |
| Observability   | Sentry, PostHog, Vercel Analytics                            | Errors, product funnels, Core Web Vitals                  |
| CI/CD           | GitHub Actions → Vercel                                      | Preview deploys per PR                                    |
| Package manager | pnpm                                                         | Deterministic workspaces                                  |
| Testing         | Vitest (unit), Playwright (e2e), @storybook/test-runner      | Full pyramid                                              |

**Versions to pin** in `package.json`:

```jsonc
{
  "dependencies": {
    "next": "14.2.x",
    "react": "18.3.x",
    "three": "0.160.x",
    "@react-three/fiber": "8.16.x",
    "@react-three/drei": "9.108.x",
    "@react-three/postprocessing": "2.16.x",
    "zustand": "4.5.x",
    "zod": "3.23.x",
    "@supabase/supabase-js": "2.45.x",
    "stripe": "16.x",
    "mp4-muxer": "4.x",
  },
}
```

Lock with pnpm, enable Renovate for safe patch bumps.

---

## 3. Repository Layout (monorepo-ready)

```
/apps
  /web                  # Next.js app (landing + product)
    /app                # App Router routes
      /(marketing)      # Public: /, /pricing, /legal
      /(app)/studio     # The 3D editor (CSR)
      /(app)/account
      /api              # Edge/Node route handlers
    /components
    /features
      /viewer           # R3F scene, controls, HUD
      /presets          # Material/lighting bundles
      /parser           # PDB/CIF parser (worker-friendly)
      /export           # PNG, MP4, GLB
      /auth
      /billing
    /lib                # cross-feature utilities (math, color, telemetry)
    /workers            # Web Worker entrypoints
    /shaders            # .glsl files (bundled via vite-plugin-glsl or raw-loader)
    /public             # presets.json, example PDBs, favicons
/packages
  /pdb-parser           # Pure TS parser, isomorphic, zero-DOM
  /scene-schema         # Zod schemas for presets + export states
  /ui                   # shared component library
/infra
  /supabase             # schema.sql, migrations, policies.sql
  /stripe               # products.json, webhooks.md
/docs
  /adr                  # Architecture Decision Records
```

Rationale: isolating `pdb-parser` and `scene-schema` into packages makes them easy to unit-test in Node and to reuse in a potential CLI/batch mode later.

---

## 4. Molecular Data Pipeline

### 4.1 Input Formats and Volumes

| Format        | Typical size   | Atoms (typical / max MVP) | Notes                      |
| ------------- | -------------- | ------------------------- | -------------------------- |
| PDB           | 100 KB – 20 MB | 2k – 150k                 | Legacy fixed-width columns |
| mmCIF / CIF   | 300 KB – 60 MB | up to ~1M                 | Modern format, star syntax |
| AlphaFold PDB | ~1 MB          | ~5k                       | Single chain predictions   |

**MVP cap:** 250k atoms. Above that, degrade to coarse (Cα backbone + spline). Hard refuse > 2M atoms with a clear UI message.

### 4.2 Parser Design

The parser is a **pure TypeScript module** (zero DOM, zero three.js imports) living in `packages/pdb-parser`. This lets us test it in Node and run it inside a Web Worker.

Public API:

```ts
export interface Atom {
  serial: number; // Int32
  element: string; // e.g. "C", "N", "O", "S", "Fe"
  name: string; // atom name within residue (CA, CB, ...)
  altLoc: string;
  resName: string; // "ALA", "HOH", ...
  chainId: string;
  resSeq: number;
  iCode: string;
  x: number;
  y: number;
  z: number;
  occupancy: number;
  tempFactor: number; // B-factor (used by color-by-bfactor)
  isHetatm: boolean;
}

export interface Structure {
  atoms: Atom[];
  bonds: Uint32Array; // pairs of atom indices (flat)
  chains: Map<string, { start: number; end: number }>;
  residues: ResidueIndex[];
  bbox: { min: Vec3; max: Vec3 };
  centroid: Vec3;
  source: 'pdb' | 'cif';
  warnings: string[];
}

export async function parse(input: ArrayBuffer | string, opts?: ParseOptions): Promise<Structure>;
```

**Implementation notes:**

- **Streaming:** read the file via `File.stream().getReader()` and feed chunks into a line splitter. Never materialize the entire text if > 10 MB. Report progress every 64 KB.
- **PDB:** parse `ATOM`/`HETATM` by fixed column positions per the official spec (cols 7-11 serial, 13-16 name, 18-20 resName, 22 chainID, 23-26 resSeq, 31-38 x, 39-46 y, 47-54 z, 55-60 occupancy, 61-66 tempFactor, 77-78 element). Do **not** split on whitespace; some fields contain spaces and some PDBs have non-conforming formatting.
- **CIF:** implement a minimal STAR tokenizer (loop_, data_, quoted strings, triple-quoted). Only extract the `_atom_site` loop. Full STAR parsing is overkill.
- **Bond inference:** if the file provides `CONECT` records, use them. Otherwise, infer bonds via a **uniform grid** spatial index: for each atom, consider neighbors in the 27 adjacent cells within `covalent_radius(A) + covalent_radius(B) + 0.4 Å`. This is O(n) with small constant.
- **Element normalization:** many PDBs leave element column blank. Fallback: trim atom name, strip digits, uppercase first two chars, lookup in element table. If still ambiguous, infer by residue + atom name (e.g. "CA" in protein = Carbon alpha).
- **Error strategy:** collect warnings, don’t throw unless the file has zero valid atoms. UI shows a yellow banner summarizing warnings.
- **Determinism:** parser must be deterministic — same input bytes → same `Structure` (atom order preserved). This matters for reproducible exports.

### 4.3 Running the Parser Off-Main-Thread

```ts
// /apps/web/workers/parser.worker.ts
import * as Comlink from 'comlink';
import { parse } from '@luminabio/pdb-parser';

const api = {
  parseFile: async (buffer: ArrayBuffer, onProgress: (p: number) => void) => {
    return parse(buffer, { onProgress });
  },
};
Comlink.expose(api);
```

```ts
// /apps/web/features/parser/useParser.ts
const workerRef = useRef<Worker>();
useEffect(() => {
  workerRef.current = new Worker(new URL('../../workers/parser.worker.ts', import.meta.url), {
    type: 'module',
  });
  return () => workerRef.current?.terminate();
}, []);
```

Transfer the `ArrayBuffer` with `Transferable` to avoid a structured clone copy on large files.

### 4.4 Data Preparation for Rendering

Once parsed, convert `Structure → RenderBuffers`:

```ts
interface RenderBuffers {
  positions: Float32Array; // length = atoms * 3
  radii: Float32Array; // length = atoms   (van der Waals)
  colors: Float32Array; // length = atoms * 3 (RGB in linear space)
  bondA: Uint32Array; // start atom index
  bondB: Uint32Array; // end atom index
  bondOrder: Uint8Array; // 1,2,3 (future: aromatic)
}
```

These feed GPU **InstancedMesh**es (one for spheres, one for cylinders) via `instanceMatrix` and per-instance attributes. This is the single biggest performance decision — see §6.

---

## 5. Rendering Architecture (R3F / three.js)

### 5.1 Scene Graph

```
<Canvas gl={{ antialias: false, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping }} dpr={[1, 2]}>
  <Suspense>
    <Environment preset="studio" />            {/* HDRI */}
    <AdaptiveDpr pixelated />
    <PerspectiveCamera makeDefault fov={28} />
    <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
    <Molecule buffers={buffers} preset={preset} />
    <PostFX preset={preset} />
    <Backdrop variant={preset.backdrop} />     {/* studio floor / seamless */}
  </Suspense>
</Canvas>
```

### 5.2 The `<Molecule>` Primitive

A single component owns three `InstancedMesh`es:

1. **Atoms (spheres):** base geometry is an `IcosahedronGeometry(1, detail)` where `detail` is adaptive (2 for ≤50k atoms, 1 for ≤150k, impostor billboards above). Instance matrix encodes position + per-element scale.
2. **Bonds (cylinders):** base geometry `CylinderGeometry(1, 1, 1, 12, 1, true)` (open-ended for perf). Instance matrix encodes midpoint + rotation + length.
3. **Ribbons (phase 2):** polyline through Cα spline → tube geometry per chain.

Updating instance matrices on preset change is cheap (`instanceMatrix.needsUpdate = true`). Updating per-instance **color** requires an `InstancedBufferAttribute('instanceColor', vec3)` and a shader-friendly material.

### 5.3 Impostor Rendering (large structures)

For > 150k atoms, swap sphere mesh for **ray-marched sphere impostors** on a camera-facing quad:

```glsl
// vertex: expand a 2-triangle quad to cover sphere bounding square
// fragment: solve ray-sphere intersection; discard if no hit; write gl_FragDepth
vec3 ray = normalize(vViewDir);
float b = dot(ray, vCenter);
float c = dot(vCenter, vCenter) - vRadius * vRadius;
float h = b*b - c;
if (h < 0.0) discard;
float t = b - sqrt(h);
vec3 hit = ray * t;
vec3 n = normalize(hit - vCenter);
...
```

Benefits: constant 2 triangles per atom, perfectly round at any zoom, writes correct depth so post-FX (DoF, SSAO) still work.

Caveat: no PBR environment reflection unless we feed the environment cube and compute specular manually. For MVP, impostors ship with simplified lambert + rim light.

### 5.4 Materials

The “Cinematic Presets” are not just colors — they are full material + lighting + post-FX bundles. Encode them in `scene-schema`:

```ts
export const PresetSchema = z.object({
  id: z.string(),
  name: z.string(),
  material: z.object({
    kind: z.enum(['physical', 'toon', 'subsurface', 'impostor']),
    baseColorMode: z.enum(['element', 'chain', 'residue', 'bfactor', 'brand']),
    brandColors: z.array(ColorHex).optional(),
    roughness: z.number().min(0).max(1),
    metalness: z.number().min(0).max(1),
    clearcoat: z.number().min(0).max(1),
    transmission: z.number().min(0).max(1), // for frosted glass
    thickness: z.number().min(0).max(10),
    emissiveIntensity: z.number().min(0).max(5),
    envMapIntensity: z.number().min(0).max(5),
  }),
  lighting: z.object({
    hdri: z.string(), // r2 key
    intensity: z.number(),
    rotation: z.number(),
    keyLight: LightSchema.optional(),
    rimLight: LightSchema.optional(),
  }),
  post: z.object({
    bloom: z
      .object({ intensity: z.number(), threshold: z.number(), smoothing: z.number() })
      .optional(),
    dof: z
      .object({ focusDistance: z.number(), focalLength: z.number(), bokehScale: z.number() })
      .optional(),
    ssao: z.object({ intensity: z.number(), radius: z.number() }).optional(),
    chromaticAberration: z.number().optional(),
    vignette: z.object({ offset: z.number(), darkness: z.number() }).optional(),
  }),
  backdrop: z.enum(['studio', 'seamless', 'transparent']),
});
```

**Shipping presets (MVP):**

1. `deep-sea-glowing` — physical + transmission 0.6, high emissive on Oxygen, dark HDRI, strong bloom.
2. `clinical-clean` — toon-ish (ramp texture) + strong SSAO + bright studio HDRI, no bloom.
3. `microscope-gold` — physical, metalness 0.9, roughness 0.25, warm HDRI, light bloom.
4. `frosted-glass` — physical + clearcoat 1 + transmission 0.9, soft DoF.
5. `organic-tissue` — subsurface scattering shader (approx via fake SSS pass), warm palette.

Each preset `.json` can be hot-reloaded during development; production ships a frozen bundle to avoid preset drift.

### 5.5 Subsurface Scattering (Organic Tissue)

Full SSS is expensive. Approximate via a **BRDF extension on `MeshPhysicalMaterial`** using `onBeforeCompile`:

```ts
material.onBeforeCompile = (shader) => {
  shader.uniforms.uSssColor = { value: new Color('#ff3b55') };
  shader.uniforms.uSssPower = { value: 2.5 };
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <lights_fragment_end>',
    `
      #include <lights_fragment_end>
      float wrap = clamp(dot(normal, directionalLights[0].direction) * 0.5 + 0.5, 0.0, 1.0);
      vec3 sss = uSssColor * pow(wrap, uSssPower);
      reflectedLight.indirectDiffuse += sss * 0.6;
    `,
  );
};
```

This is a wrap-light hack but reads as “tissue” for most proteins at marketing resolutions.

### 5.6 Post-Processing

Order matters:

```
Render → SSAO → Bloom (selective by emissive) → DoF → ToneMapping (ACES) → SMAA → Vignette → ChromaticAberration → Output
```

Use selective bloom (via EffectComposer’s `SelectiveBloom`) so only atoms with high emissive glow. Non-emissive atoms stay crisp.

Tone mapping belongs **inside** the composer, not on the renderer, so post-FX work in linear HDR.

### 5.7 Color Management

- `THREE.ColorManagement.enabled = true`.
- All textures: `texture.colorSpace = SRGBColorSpace` (albedo, HDRI uses `LinearSRGBColorSpace`).
- Output: `renderer.outputColorSpace = SRGBColorSpace`.
- Brand hex inputs: parse via `new Color('#aabbcc').convertSRGBToLinear()` before feeding materials. This is the #1 bug in “why does my brand color look washed out” — handle it once in a `toLinear(hex)` helper and never again.

### 5.8 Element Color Table (default)

A canonical lookup (CPK with modern tweaks) lives in `packages/scene-schema/elements.ts`:

```ts
export const CPK: Record<string, [number, number, number]> = {
  H: [0.95, 0.95, 0.95],
  C: [0.3, 0.3, 0.33],
  N: [0.2, 0.44, 0.9],
  O: [0.9, 0.2, 0.2],
  S: [0.95, 0.8, 0.2],
  P: [0.95, 0.55, 0.25],
  Fe: [0.9, 0.35, 0.1],
  // ...
};
```

Van der Waals radii: another lookup, same package. Keep units in Ångströms, convert in the view matrix only.

---

## 6. Performance Engineering

### 6.1 Budgets

| Metric                               | Target (MVP)                           |
| ------------------------------------ | -------------------------------------- |
| First meaningful paint (landing)     | ≤ 1.2 s on 4G                          |
| Time to first frame in Studio        | ≤ 2.0 s cold cache                     |
| Steady-state FPS @ 150k atoms, 1440p | ≥ 55 fps                               |
| PNG 4K export                        | ≤ 4 s on M1 / mid-range laptop         |
| MP4 360° turntable, 1080p, 10s       | ≤ 15 s on same hardware                |
| JS bundle (studio route)             | ≤ 450 KB gzipped (excl three.js chunk) |

### 6.2 Three.js specifics

- `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` — never 3+ unless user requests 8K export.
- `renderer.info.render.calls` must stay in single digits (3–5) in steady state. If climbing, something broke instancing.
- `THREE.Cache.enabled = true`.
- Dispose geometries, materials, textures on preset switch (`.dispose()`) — leaks will crash on long sessions.
- Prefer `InstancedBufferGeometry` over per-mesh.
- Freeze matrices: `mesh.matrixAutoUpdate = false; mesh.updateMatrix();` where possible.
- Use `BatchedMesh` (three.js 0.160+) for ribbons/multi-geometry scenes.

### 6.3 Adaptive Quality

A `QualityController` watches `requestAnimationFrame` deltas. If median frame > 20 ms over 60 frames:

1. Drop DPR step (2.0 → 1.5 → 1.0).
2. Lower sphere detail (2 → 1 → 0).
3. Disable SSAO, then DoF.
4. Switch to impostors.

Return to higher quality after 180 stable frames.

### 6.4 Memory

Rendering 1M atoms = ~24 MB floats for positions alone. Realistic cap on mid-range: ~400k atoms before Chrome tab GCs painfully. Enforce a soft limit of 250k and a hard limit of 500k in `pdb-parser` with a user-visible warning.

Explicit `URL.revokeObjectURL` for blobs created during export. Textures from `KTX2Loader` (for HDRIs) should be transcoded to BasisU to cut VRAM 4–8×.

### 6.5 WebGPU (future, feature-flagged)

Keep the renderer behind an abstraction (`createRenderer(canvas, { api })`). WebGPU gives us: compute shaders for bond inference on GPU, better instancing throughput, better MSAA. Not MVP — stub only.

---

## 7. Export Pipeline

### 7.1 PNG Export

**Flow:**

1. User clicks “Export PNG @4K” → modal confirms resolution + transparency.
2. We **re-render offscreen** rather than reading the live canvas:

```ts
export async function exportPNG({ width, height, transparent, scene, camera, preset }: ExportOpts) {
  const renderer = new WebGLRenderer({
    antialias: true,
    alpha: transparent,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = SRGBColorSpace;
  const target = new WebGLRenderTarget(width, height, { samples: 4 });
  // reconfigure post-FX composer at target res
  const composer = buildComposer(renderer, scene, camera, preset, target);
  composer.render();
  const blob = await canvasToBlob(renderer.domElement, 'image/png');
  renderer.dispose();
  return blob;
}
```

3. For 4K/8K, do it inside a Web Worker with `OffscreenCanvas` (Chrome/Edge/Firefox 105+). Safari fallback: do it on main thread but show progress UI.
4. Save with `showSaveFilePicker` where available (Chromium), else `<a download>`.
5. **Watermark on free tier:** draw a semi-transparent logo in a top-level Canvas 2D pass after the WebGL render. Pro tier skips this pass based on entitlement.

### 7.2 MP4 Turntable Export

Prefer **WebCodecs** over ffmpeg.wasm (10×+ faster, hardware accelerated).

```ts
async function exportTurntable({ seconds, fps, width, height, scene, camera, pivot }) {
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => console.error(e),
  });
  encoder.configure({ codec: 'avc1.640028', width, height, bitrate: 12_000_000, framerate: fps });
  const muxer = new Mp4Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width, height },
  });

  const total = seconds * fps;
  for (let i = 0; i < total; i++) {
    const t = i / total;
    camera.position.applyAxisAngle(up, (Math.PI * 2) / total);
    camera.lookAt(pivot);
    composer.render();
    const frame = new VideoFrame(renderer.domElement, { timestamp: (i / fps) * 1e6 });
    encoder.encode(frame, { keyFrame: i % fps === 0 });
    frame.close();
    if (encoder.encodeQueueSize > 8) await new Promise((r) => queueMicrotask(r as any));
  }
  await encoder.flush();
  muxer.finalize();
  return new Blob([muxer.target.buffer], { type: 'video/mp4' });
}
```

Fallback (Safari < 17, Firefox without WebCodecs): render frames to PNG, feed to `ffmpeg.wasm`. Prewarn user — this is slow (10–60s).

GIF: same frame capture, pipe to `gif.js`. Cap at 480p, 15 fps, 6 seconds — anything larger produces 20+ MB files.

### 7.3 GLB Export

```ts
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
const exporter = new GLTFExporter();
exporter.parse(scene, (gltf) => saveAs(new Blob([gltf as ArrayBuffer]), 'model.glb'), {
  binary: true,
  embedImages: true,
});
```

**Gotchas:**

- GLB doesn’t natively support `MeshPhysicalMaterial.transmission` without the `KHR_materials_transmission` extension — enable via `exporter.register(w => new KHRMaterialsTransmissionExporter(w))` (custom; three.js ships partial support).
- Post-FX, HDRIs, bloom, DoF are **not** exported — bake what you can into materials, or export a “bake sheet” PNG next to the GLB.
- Validate every export against **Khronos glTF-Validator** in CI (headless). A broken GLB in a user’s website is a brand hit.

### 7.4 Transparent Background

For PNG with transparency, enable premultiplied alpha correctly:

```ts
renderer = new WebGLRenderer({ alpha: true, premultipliedAlpha: true });
scene.background = null;
// but bloom pass needs a dark clear; use separate transparent render target and composite
```

Bloom + transparency is a known three.js footgun. Use a **two-pass approach**: render opaque + bloom to a target, then alpha-blend over `rgba(0,0,0,0)`.

---

## 8. SaaS Backend

### 8.1 Supabase Schema

```sql
-- users is auto-managed by supabase.auth
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  company text,
  created_at timestamptz default now()
);

create type plan_tier as enum ('free', 'pro', 'business');

create table public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text unique not null,
  stripe_subscription_id text unique,
  tier plan_tier not null default 'free',
  current_period_end timestamptz,
  cancel_at_period_end boolean default false,
  updated_at timestamptz default now()
);

create table public.export_events (
  id bigserial primary key,
  user_id uuid references auth.users(id) on delete set null,
  kind text not null check (kind in ('png','mp4','gif','glb')),
  resolution text,
  tier_at_export plan_tier,
  created_at timestamptz default now()
);

create index on public.export_events (user_id, created_at desc);
```

**Row Level Security (always on):**

```sql
alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.export_events enable row level security;

create policy "self read profile" on public.profiles for select using (auth.uid() = id);
create policy "self upsert profile" on public.profiles for insert with check (auth.uid() = id);
create policy "self update profile" on public.profiles for update using (auth.uid() = id);

create policy "self read subscription" on public.subscriptions for select using (auth.uid() = user_id);
-- subscriptions.insert/update ONLY by service role (Stripe webhook) — no client policy.

create policy "self insert export event" on public.export_events for insert with check (auth.uid() = user_id);
create policy "self read export events" on public.export_events for select using (auth.uid() = user_id);
```

### 8.2 Entitlements

Entitlements are **cached in a short-lived signed JWT** issued by an Edge Function. The browser caches it in memory + sessionStorage.

```ts
// /app/api/entitlements/route.ts (Edge)
export const runtime = 'edge';
export async function GET(req: Request) {
  const supa = createEdgeClient(req);
  const {
    data: { user },
  } = await supa.auth.getUser();
  if (!user) return new Response('unauth', { status: 401 });

  const { data: sub } = await supa
    .from('subscriptions')
    .select('tier, current_period_end')
    .eq('user_id', user.id)
    .single();
  const tier = sub?.tier ?? 'free';
  const token = await signJWT(
    {
      sub: user.id,
      tier,
      features: FEATURES_BY_TIER[tier],
      exp: Math.floor(Date.now() / 1000) + 300, // 5 min
    },
    process.env.ENTITLEMENT_SIGNING_KEY!,
  );
  return Response.json({ token, tier });
}
```

Client re-fetches on 401 from a feature gate or every 4 minutes.

**Why signed, short-lived:** we never trust `tier` from localStorage. The export route-handler verifies the JWT before issuing e.g. a non-watermarked 4K entitlement claim. The signing key stays server-side.

### 8.3 Stripe Integration

- **Products:** `pro_monthly`, `pro_annual`, `business_monthly`, `business_annual`. Store price IDs in env vars; never hardcode in UI.
- **Checkout:** `/api/stripe/checkout` creates Checkout Session with `metadata.user_id = auth.uid`, `success_url` back to `/account?checkout=success`.
- **Portal:** `/api/stripe/portal` creates a Billing Portal session so users can cancel/update card.
- **Webhook:** `/api/stripe/webhook` (Node runtime, needs raw body). Verify signature with `stripe.webhooks.constructEvent`. Handle:
  - `checkout.session.completed` → upsert `subscriptions`.
  - `customer.subscription.updated` / `.deleted` → sync tier + period end.
  - `invoice.payment_failed` → downgrade to `free` after 2 retries (configurable grace period).
- **Idempotency:** keep a `webhook_events(id text primary key, received_at timestamptz)` table and reject repeats.
- **Testing:** `stripe-cli listen --forward-to localhost:3000/api/stripe/webhook` in dev; include a webhook integration test with the Stripe test fixtures.

### 8.4 Auth

Supabase Auth with:

- Email magic link (default).
- Google OAuth, GitHub OAuth.
- Enforce email domain allowlist? No — this is a self-serve SaaS.
- Password reset handled by Supabase.
- Session storage: Supabase SSR helpers in Next.js App Router (`@supabase/ssr`). Session is in httpOnly cookie, never readable by JS → mitigates XSS token theft.

### 8.5 Rate Limits

Edge Functions use `@upstash/ratelimit` with Redis-free Edge primitives (or Vercel KV). Example: 20 entitlement refreshes / min / IP; 60 analytics events / min / user.

Export operations themselves are client-side, so there is no server rate limit to enforce — but we do log `export_events` (count only, no file bytes) to detect anomalous abuse of free tier watermark bypass attempts.

---

## 9. Frontend Application Architecture

### 9.1 Routes (Next.js App Router)

```
/                             (marketing landing, SSG)
/pricing                      (SSG)
/legal/privacy, /legal/terms  (SSG, legal content from CMS or MD)
/login                        (CSR)
/account                      (SSR, user profile + billing portal link)
/studio                       (CSR, the 3D editor; the heart of the product)
/embed/[shareId]              (Phase 2, iframe-friendly viewer)
```

### 9.2 State Model (Zustand)

```ts
interface StudioState {
  file: { name: string; size: number } | null;
  structure: Structure | null; // immutable after parse
  buffers: RenderBuffers | null; // regenerated from preset
  presetId: string;
  presetOverrides: Partial<Preset>; // user tweaks (color, intensity)
  cameraState: {
    position: [number, number, number];
    target: [number, number, number];
    fov: number;
  };
  quality: 'auto' | 'high' | 'ultra';
  entitlement: { tier: Tier; features: Features; exp: number } | null;
  // actions
  loadFile(f: File): Promise<void>;
  setPreset(id: string): void;
  applyBrandColors(hexes: string[]): void;
  exportPng(opts: PngOpts): Promise<void>;
  exportMp4(opts: Mp4Opts): Promise<void>;
  exportGlb(): Promise<void>;
}
```

- The R3F canvas **does not read directly from Zustand per-frame** for anything hot. Instead, imperative handles (`useRef`) update object properties outside React — classic three.js escape hatch. Zustand is used only for discrete user actions and HUD.
- Undo/redo via Zustand middleware (`zundo`) for user tweaks (colors, intensities). Camera is excluded from history.

### 9.3 Accessibility

- Full keyboard navigation of the sidebar.
- `role="application"` on the canvas with screen-reader announcement “3D molecular viewer, use arrow keys to rotate”.
- Keyboard shortcuts (`R` reset view, `1-5` presets, `E` export) — must respect `prefers-reduced-motion` for turntable preview (replace spin with slow 90° wobble).
- Color accessibility: never encode essential info (e.g., chain identity) in color alone — add text labels in the HUD.

### 9.4 Internationalization

`next-intl`. MVP ships English only; keys structured and extracted from day one so adding languages is non-breaking.

### 9.5 Component Library

shadcn/ui over Radix primitives. Dark mode by default (biotech aesthetic). Design tokens in CSS vars so themes can be swapped.

---

## 10. Security

### 10.1 Threat Model (STRIDE-lite)

| Asset             | Threats                           | Mitigations                                                                                     |
| ----------------- | --------------------------------- | ----------------------------------------------------------------------------------------------- |
| User PDB file     | Exfiltration                      | Zero-upload architecture; CSP; SRI; publish architecture openly                                 |
| Auth session      | Session hijack                    | HttpOnly SameSite=Lax cookies; short rotating refresh; 2FA via Supabase                         |
| Stripe webhook    | Spoofed events                    | Signature verification; idempotency table                                                       |
| Entitlement token | Forgery                           | HS256 or EdDSA signed server-side; 5 min TTL; verified on every gated action                    |
| Export watermark  | Bypass by patched JS              | Not a critical IP — this is a free→pro conversion lever, not DRM. Accept imperfect enforcement. |
| XSS               | Injected scripts stealing session | Strict CSP, no inline eval, no user-generated HTML; sanitize preset JSON via Zod                |

### 10.2 Content Security Policy

```
default-src 'self';
script-src 'self' 'wasm-unsafe-eval' https://js.stripe.com https://*.vercel-insights.com;
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob: https://*.cloudflare.com;
font-src 'self' data:;
connect-src 'self' https://*.supabase.co https://api.stripe.com https://*.sentry.io https://*.posthog.com;
frame-src https://js.stripe.com https://hooks.stripe.com;
worker-src 'self' blob:;
object-src 'none';
base-uri 'self';
frame-ancestors 'none';
```

`wasm-unsafe-eval` is required for ffmpeg.wasm fallback and KTX2Loader. Keep `unsafe-inline` only for styles until Tailwind can be served with nonces.

### 10.3 Subresource Integrity

All CDN scripts (Stripe.js) loaded with `integrity=` attribute and `crossorigin="anonymous"`.

### 10.4 Secrets

- `.env.local` only. `.gitleaks` in CI.
- Supabase service role key only in Edge/Node routes, never shipped to client.
- Rotate on compromise; document rotation runbook in `/docs/runbooks/secret-rotation.md`.

### 10.5 Dependency Hygiene

- `pnpm audit --prod` in CI (non-blocking warnings, blocking criticals).
- Renovate PRs auto-approved for patch bumps on devDeps; manual review on prod deps.
- Pin `three` and `@react-three/*` versions tightly — minor updates have historically broken shaders.

### 10.6 Privacy & Compliance

- GDPR: self-serve delete-my-account from `/account` cascades `profiles`, `subscriptions`, `export_events` (keep anonymized aggregate for business metrics).
- Cookie banner only if telemetry enabled by user (opt-in in EU). Use PostHog with `opt_out_capturing_by_default: true` for EU IPs (geo via Vercel edge).
- Privacy policy explicitly states: **we never see your molecular data**. This is both legal and marketing.

---

## 11. Testing Strategy

### 11.1 Unit (Vitest)

- `pdb-parser`: fixture-driven. Pack ~20 PDBs covering: standard proteins, missing element column, 100k+ atoms, CONECT-only HETATMs, mmCIF with `loop_`, malformed files, Windows CRLF.
- Snapshot the `Structure` output (atom count, bbox, first/last atom).
- Math utils (bond inference grid, color conversions) → property-based tests via `fast-check`.

### 11.2 Component (Vitest + Testing Library)

- UI components in isolation.
- Preset selector emits correct Zod-validated preset.

### 11.3 Visual Regression (Storybook + Chromatic or Playwright screenshots)

- Each preset × a canonical PDB (1ubq, 7bz5, 4hhb) → golden PNG. Diff on PR.
- WebGL is non-deterministic across GPUs; accept 2–3% pixel diff threshold.

### 11.4 End-to-End (Playwright)

- Flows: landing → signup → load local PDB → switch preset → export PNG free (watermark present) → upgrade → export PNG pro (no watermark) → cancel from portal.
- Playwright with Chromium (WebGL available via `--use-gl=angle`).

### 11.5 Load / Perf

- Lighthouse CI on each PR for landing + /studio.
- Custom bench harness: open /studio with a 150k-atom structure, measure FPS over 10 seconds, fail CI if median < 50 fps on the reference runner (GitHub Actions Linux + llvmpipe is NOT acceptable — use a self-hosted runner with a real GPU, or Mac M1 runner).

### 11.6 Contract Tests

- Stripe webhook handler against official Stripe fixtures.
- Entitlement JWT: sign + verify roundtrip; expired token rejection.

### 11.7 Coverage Policy

80% statement coverage on `pdb-parser` and `scene-schema`. UI and R3F code is coverage-exempt (visual regression covers it).

---

## 12. CI/CD

### 12.1 GitHub Actions

```yaml
# .github/workflows/ci.yml (outline)
jobs:
  install:
    runs-on: ubuntu-latest
    steps: [checkout, setup pnpm, pnpm install --frozen-lockfile]
  lint: { needs: install, run: pnpm lint && pnpm typecheck }
  unit: { needs: install, run: pnpm test:unit }
  e2e: { needs: install, run: pnpm test:e2e }
  build: { needs: install, run: pnpm build }
  visual: { needs: build, run: pnpm chromatic -- --exit-zero-on-changes }
```

### 12.2 Preview Deployments

Every PR → Vercel preview URL. PR template includes:

- [ ] Linked ADR if architectural change
- [ ] Visual regression reviewed
- [ ] Perf budget respected (bundle analyzer report attached)
- [ ] Security review if changes `middleware`, `/api`, or auth

### 12.3 Release

- `main` deploys to production via Vercel.
- Database migrations: Supabase CLI (`supabase db push`) runs in a separate workflow with manual approval.
- Feature flags via a tiny table `feature_flags(key, enabled, user_ids jsonb)` so we can gate /studio/webgpu or MP4 encoder choice per cohort.

---

## 13. Observability

### 13.1 Error Tracking

- Sentry FE SDK. Scrub payloads: never attach File names, never attach parsed `Structure`.
- Source maps uploaded on every deploy.
- Capture WebGL context-loss events specifically (`webglcontextlost` event on the canvas) — these are our most informative crashes.

### 13.2 Product Analytics

- PostHog. Events:
  - `studio_opened`, `file_parsed{atoms, elapsed_ms}`, `preset_switched{id}`, `export_requested{kind,res}`, `export_completed{elapsed_ms}`, `upgrade_cta_clicked`.
- No file names, no molecular data. Atom count is numeric only.

### 13.3 Core Web Vitals

Vercel Analytics + web-vitals in production. Alert on p75 LCP > 2.5s for landing.

### 13.4 Backend Health

- Supabase has native dashboards for query latency.
- Stripe webhook success rate: Sentry breadcrumb on each webhook; alert on >1% failure 24h.

### 13.5 Runbooks

Each alert links to `/docs/runbooks/<id>.md` with: symptom, diagnosis commands, remediation.

---

## 14. Deployment & Infrastructure

### 14.1 Environments

| Env        | URL                   | Branch    | DB                | Stripe    | Purpose    |
| ---------- | --------------------- | --------- | ----------------- | --------- | ---------- |
| dev        | localhost             | any       | local supabase    | test mode | local      |
| preview    | `*.vercel.app`        | PR        | shared staging DB | test mode | PR review  |
| staging    | staging.luminabio.com | `staging` | staging project   | test mode | pre-prod   |
| production | luminabio.com         | `main`    | prod project      | live mode | real users |

### 14.2 Domains and DNS

- `luminabio.com` (apex, A record to Vercel anycast).
- `www` CNAME to apex.
- `*.luminabio.com` CNAME for wildcard preview subdomains if we move off vercel.app for embeds.
- MX records: use a dedicated transactional provider (Postmark/Resend). Supabase emails come from `noreply@mail.luminabio.com` via SMTP.

### 14.3 Static Assets

- HDRIs (~5–30 MB each) in Cloudflare R2 behind a public bucket. Cache-Control: `public, max-age=31536000, immutable`. Content-addressed filenames (`studio_a1b2c3.hdr`) so changes bust cache.
- Preset JSON ships with the app bundle (not R2) — they are tiny, and must version with code.

### 14.4 Backups

- Supabase: daily automated backups + weekly manual snapshot before migrations.
- Point-in-time recovery enabled on paid tier.
- Stripe is source of truth for billing — if DB restored from stale backup, replay Stripe events to resync subscriptions.

### 14.5 Costs (order-of-magnitude estimate at 1k MAU)

| Line            | Monthly                        |
| --------------- | ------------------------------ |
| Vercel Pro      | $20 + overages                 |
| Supabase Pro    | $25                            |
| Cloudflare R2   | <$5                            |
| Stripe fees     | 2.9% + $0.30 per txn           |
| Sentry          | $26 team                       |
| PostHog         | $0 (free tier up to 1M events) |
| Domain + email  | $5                             |
| **Total fixed** | **~$80–120/mo**                |

Infrastructure is designed to stay under $200/mo until 10k MAU because the heavy compute is in the user’s browser.

---

## 15. Scalability Posture

Because rendering is client-side, our scaling story is unusual:

- **CDN scale:** Vercel + Cloudflare already handle 10M+ req/s. The landing page scaling is not our problem.
- **Database:** `subscriptions` grows O(users). `export_events` grows O(exports). Even at 100k users averaging 10 exports/mo = 1M rows/mo → 12M/yr. Negligible for Postgres with proper indexing. Add partitioning if we cross 100M.
- **Hot path on backend:** entitlement issuance. It’s a single-row read. At p99 10ms on Supabase Edge, we handle 10k RPS trivially.
- **Hot path on frontend:** parsing + rendering. These scale **per device**. The main investment is adaptive quality (§6.3).

The only operational scaling risk is **support cost**: biotech users will send unusual PDBs and expect them to work. Instrument parser warnings deeply.

---

## 16. Data Model & Shareability (Phase 2 preview)

Although we don’t store PDBs, we can store **non-sensitive derived view state** when users opt in to share:

```sql
create table public.shared_views (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  preset_id text not null,
  preset_overrides jsonb,
  camera jsonb,
  pdb_hash text,   -- SHA-256 of the file, for de-dup/analytics only; no bytes stored
  pdb_source text, -- 'rcsb:7bz5' if from public PDB; null if local
  created_at timestamptz default now(),
  revoked_at timestamptz
);
```

Embed widget resolves `shareId` → fetches public PDB from RCSB (if `pdb_source` is set) → applies preset. If `pdb_source` is null (private file), the embed shows “Private — asking owner for the file.” and user re-drops it locally.

This preserves the IP guarantee while enabling shareable viewers.

---

## 17. Developer Experience

### 17.1 Local Setup

```bash
pnpm install
cp .env.example .env.local
pnpm supabase start      # local Postgres + GoTrue
pnpm dev                 # Next.js
```

Make targets alternative (`Taskfile.yml` or `justfile`) because npm scripts chain poorly.

### 17.2 Scripts

- `pnpm new:preset` scaffolds a preset file + visual regression story.
- `pnpm bench:parse <file.pdb>` runs the parser in Node and prints timings.
- `pnpm validate:glb <file.glb>` runs Khronos glTF-Validator.

### 17.3 ADRs

Every architectural decision ≥ 1 engineer-week of implied work gets an ADR in `/docs/adr/NNNN-title.md`. Minimum content: context, decision, consequences, alternatives considered. Keep them short (<500 words) and immutable (supersede, don’t edit).

### 17.4 Onboarding

Target: a new senior engineer ships a non-trivial PR within 3 days. Enablers:

- `/docs/architecture.md` (abbreviated version of this report).
- Storybook running every component.
- A `playground.pdb` in `apps/web/public/examples/` so every dev has a working file.

---

## 18. Risk Register (technical)

| Risk                                                    | Likelihood             | Impact               | Mitigation                                                          |
| ------------------------------------------------------- | ---------------------- | -------------------- | ------------------------------------------------------------------- |
| WebGL context loss on large structures                  | Medium                 | High (crash)         | Catch `webglcontextlost`, auto-downgrade to impostors, offer retry  |
| Safari diverges on WebCodecs                            | High                   | Medium               | ffmpeg.wasm fallback path tested in CI                              |
| GLTFExporter fails for exotic materials                 | Medium                 | High (bad export)    | Validate GLB on export; block download if invalid, offer PNG        |
| Users expect SMILES / mol2 support                      | High                   | Medium (churn)       | Explicit roadmap page; add RDKit.js in Phase 2 for small molecules  |
| Three.js breaking changes                               | High (every ~3 months) | Medium               | Pinned versions; renovate PRs with visual regression gate           |
| Over-promising “100% IP safe” and leaking via analytics | Low                    | Catastrophic (trust) | Explicit allowlist for telemetry fields; code review checklist item |
| Shader bugs on Intel iGPUs                              | High                   | Medium               | Keep a `--safe-mode` query param that disables post-FX              |

---

## 19. 90-Day Execution Plan (engineering only)

**Weeks 1–2 — Foundations**

- Monorepo skeleton, CI, lint, pre-commit, pnpm workspace.
- `pdb-parser` v0 with fixtures.
- Minimal R3F viewer renders instanced spheres from parsed structure.

**Weeks 3–4 — Aesthetics**

- 5 presets implemented and visually locked.
- Post-FX pipeline (bloom, SSAO, DoF, tone mapping, SMAA).
- HDRI loader + 3 production HDRIs on R2.

**Weeks 5–6 — Exports**

- PNG 4K export off-main-thread.
- GLB export + validator in CI.
- Watermark pipeline for free tier.

**Weeks 7–8 — SaaS Wrapper**

- Supabase schema + RLS.
- Stripe Checkout + webhook + Portal.
- Entitlement JWT + feature gating.

**Weeks 9–10 — MP4 + Polish**

- Turntable MP4 via WebCodecs; ffmpeg.wasm fallback.
- Adaptive quality controller.
- Accessibility pass.

**Weeks 11–12 — Hardening**

- Playwright full e2e matrix.
- Visual regression on all presets × 10 fixture PDBs.
- Launch checklist (status page, uptime monitoring, incident runbooks).
- Soft launch to 20 biotech contacts; collect telemetry.

Beyond Day 90: embeddable widgets, brand palette editor, SMILES/mol2, WebGPU renderer, team seats.

---

## 20. Open Questions

1. **Do we support implicit solvent surface rendering** (Connolly surface)? High visual impact, moderate compute cost (marching cubes on GPU). Candidate for Phase 2.
2. **AlphaFold confidence coloring**: should the default be pLDDT-colored for AF structures? Likely yes — detect AF via file header, auto-apply.
3. **Mobile support**: do we offer a Studio on mobile, or redirect to desktop? Recommend: view-only on mobile for shared embeds, no editor.
4. **Team plan**: shared presets and brand palettes across a workspace — this adds a `workspaces` table and non-trivial permission work. Defer until business tier has ≥20 customers requesting it.
5. **Offline mode**: with a service worker + bundled HDRIs, Studio could run offline entirely. Marketing goldmine (“airgapped render”) for pharma. Scope: ~1 engineer-week post-MVP.

---

## 21. Glossary

- **Ångström (Å):** 1e-10 meters. Atomic distances.
- **B-factor:** Debye–Waller temperature factor; higher = more atomic motion / less certainty. Often visualized as color.
- **Cα (Calpha):** The alpha-carbon of an amino acid residue. Used as the backbone trace point for ribbons.
- **CONECT record:** PDB record listing explicit bonds between atoms.
- **CPK coloring:** The Corey-Pauling-Koltun convention (H=white, C=black/grey, N=blue, O=red, S=yellow, …).
- **DoF:** Depth of Field — simulated camera focus blur.
- **HDRI:** High-dynamic-range image used as environment map for PBR reflections.
- **pLDDT:** AlphaFold’s per-residue confidence score (0–100).
- **PBR:** Physically Based Rendering — material model using roughness/metalness.
- **R3F:** React Three Fiber — React renderer for three.js.
- **RLS:** Row Level Security in Postgres/Supabase.
- **Van der Waals radius:** Effective sphere radius of an atom for packing.

---

_End of report. Owner: platform engineering. Review cadence: quarterly or on any architectural change (new renderer, new pricing tier, new data format)._

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
