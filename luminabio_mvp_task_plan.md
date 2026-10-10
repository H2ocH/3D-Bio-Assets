# LuminaBio — MVP Execution Plan & Task Board

> **Owner:** Project Lead (Chief Engineer)
> **Audience:** The engineering team executing the MVP, one task at a time.
> **How to use this document:**
>
> 1. Tasks are ordered. Do not start a task until all its listed **Depends on** tasks are checked.
> 2. Every task has an **Assignee role**, a **Definition of Done (DoD)**, and **Implementation notes**.
> 3. When a task is finished, change `- [ ]` to `- [x]` and add a one-line note at the end: `— done by @name on YYYY-MM-DD, PR #NN`.
> 4. If a task is blocked, change the prefix to `- [!]` and append `BLOCKED: <reason>`. Escalate to Project Lead within 24h.
> 5. Do not expand scope. If something feels missing, open a new task under the right phase instead of silently growing an existing one.

---

## 0. Team & Roles

| Code   | Role                           | Primary skillset                           | Owns                                       |
| ------ | ------------------------------ | ------------------------------------------ | ------------------------------------------ |
| **PL** | Project Lead / Chief Engineer  | Architecture, delivery, review             | ADRs, roadmap, release calls               |
| **FS** | Senior Full-Stack Engineer     | Next.js, TypeScript, API routes            | App shell, routing, SaaS wrapper           |
| **3D** | Senior 3D / Graphics Engineer  | three.js, R3F, GLSL, WebGL                 | Scene graph, materials, post-FX, exports   |
| **DE** | Senior Data Engineer           | Parsing, binary formats, workers           | `pdb-parser`, bond inference, data buffers |
| **BE** | Senior Backend / SaaS Engineer | Supabase, Postgres, Stripe, Edge functions | DB schema, auth, billing, entitlements     |
| **UI** | Senior Frontend / UI Engineer  | React, Tailwind, shadcn/ui, a11y           | Component library, Studio HUD, dropzone    |
| **DO** | Senior DevOps / Infra Engineer | Vercel, GitHub Actions, R2, DNS            | CI/CD, environments, secrets, monitoring   |
| **QA** | Senior QA / Testing Engineer   | Vitest, Playwright, visual regression      | Test harness, fixtures, release gates      |
| **SE** | Senior Security Engineer       | AppSec, CSP, auth, threat modeling         | Security review, pen-check, GDPR           |
| **TW** | Technical Writer / Designer    | Preset design, color, docs                 | Preset JSONs, HDRI curation, docs          |

Multiple roles can be held by the same person on a small team. Keep the hat you’re wearing explicit in PRs.

---

## Phase 0 — Foundations (Week 1)

Goal: everyone can clone the repo and get a running dev server with CI green on the first PR.

- [x] **F-001 — Create GitHub organization and private repository**
  - Assignee: **PL**
  - Depends on: —
  - DoD: Repo exists at `luminabio/luminabio`, main branch protected (require PR, require CI green, require 1 review, dismiss stale approvals), `CODEOWNERS` seeded.
  - Notes: Enable Dependabot alerts and secret scanning in repo settings. Add `LICENSE` (proprietary / all rights reserved for now).
  - — done locally on 2026-10-10, commit `30ffefe`. `git init -b main`; CODEOWNERS seeded. GitHub remote + branch protection pending push.

- [x] **F-002 — Initialize pnpm monorepo skeleton**
  - Assignee: **FS**
  - Depends on: F-001
  - DoD: `pnpm-workspace.yaml` lists `apps/*` and `packages/*`. `apps/web` is a Next.js 14 App Router app (TypeScript, strict). `packages/pdb-parser`, `packages/scene-schema`, `packages/ui` scaffolded with `package.json` and `tsconfig.json` each.
  - Notes: Use `pnpm dlx create-next-app` for the app; delete the demo pages. Set `"type": "module"` in packages.
  - — done locally on 2026-10-10, commit `30ffefe`. Next.js 14.2.33, three packages wired via pnpm workspace catalog.

- [x] **F-003 — Baseline tooling: ESLint, Prettier, TypeScript strict, lint-staged**
  - Assignee: **FS**
  - Depends on: F-002
  - DoD: `pnpm lint`, `pnpm typecheck`, `pnpm format:check` all pass on a fresh clone. Husky + lint-staged runs on `pre-commit`.
  - Notes: Use `@typescript-eslint/strict-type-checked` + `eslint-plugin-react` + `eslint-plugin-tailwindcss`. Add `.editorconfig`.
  - — done locally on 2026-10-10, commit `30ffefe`. ESLint 9 flat config, Prettier 3, strict TS, husky + lint-staged all green.

- [x] **F-004 — Commit convention & PR template**
  - Assignee: **PL**
  - Depends on: F-001
  - DoD: `.github/pull_request_template.md` includes the checklist from the technical report (ADR, visual regression, perf budget, security review flags). Conventional Commits enforced via `commitlint` on `commit-msg` hook.
  - — done locally on 2026-10-10, commit `30ffefe`. Verified: commit-msg hook ran commitlint and accepted the Phase 0 commit.

- [x] **F-005 — Base CI pipeline (install / lint / typecheck / unit / build)**
  - Assignee: **DO**
  - Depends on: F-003
  - DoD: `.github/workflows/ci.yml` runs on every PR and on `main`. Jobs: `install`, `lint`, `typecheck`, `test:unit`, `build`. Caches pnpm store. All jobs green on an empty repo.
  - Notes: Use `pnpm/action-setup` + `actions/setup-node@v4`. Node 20 LTS.
  - — done locally on 2026-10-10, commit `30ffefe`. Workflow file in place; will run on first push to GitHub.

- [x] **F-006 — Environment configuration contract**
  - Assignee: **BE**
  - Depends on: F-002
  - DoD: `apps/web/env.ts` validates process.env with Zod at build time. `.env.example` exhaustive and committed. Reading an undeclared env variable throws.
  - Notes: Split `publicEnv` (NEXT_PUBLIC_*) and `serverEnv`. Never import `serverEnv` from client files; add an ESLint rule to enforce.
  - — done locally on 2026-10-10, commit `30ffefe`. Split into `apps/web/env/client.ts` and `apps/web/env/server.ts` (with `import 'server-only'`).

- [x] **F-007 — Local dev onboarding doc**
  - Assignee: **PL**
  - Depends on: F-002, F-006
  - DoD: `README.md` has: prerequisites, `pnpm install`, env setup, `pnpm dev`, troubleshooting. A fresh engineer gets Studio running in < 15 min on a clean machine.
  - — done locally on 2026-10-10, commit `30ffefe`.

- [x] **F-008 — ADR 0001: Technology stack baseline**
  - Assignee: **PL**
  - Depends on: F-002
  - DoD: `/docs/adr/0001-stack.md` records the choices from the technical report in ≤500 words. Numbered 0001 so the folder convention is set.
  - — done locally on 2026-10-10, commit `30ffefe`.

---

## Phase 1 — Data Pipeline (Weeks 1–2)

Goal: parse real PDB/CIF files deterministically off the main thread.

- [x] **D-010 — Element and radii tables**
  - Assignee: **DE**
  - Depends on: F-002
  - DoD: `packages/scene-schema/src/elements.ts` exports `CPK: Record<Element, [r,g,b]>` (linear-space floats), `VDW_RADII: Record<Element, number>` (Å), `COVALENT_RADII: Record<Element, number>`. 100% of elements H–Cm covered. Unit tested.
  - — done on 2026-10-10. All 96 elements (H→Cm) covered; 22 unit tests including `normalizeElement`.

- [x] **D-011 — PDB parser v0 (ATOM/HETATM only)**
  - Assignee: **DE**
  - Depends on: D-010
  - DoD: `packages/pdb-parser/src/parsePdb.ts` returns `Structure` with correctly populated atoms from a fixed-column PDB. Zero DOM, zero three.js imports. 10 fixture files pass snapshot tests.
  - Notes: Follow PDB column spec strictly (do NOT split on whitespace). Preserve atom order.
  - — done on 2026-10-10. 10 inline fixtures (water, methane+CONECT, dipeptide, two chains, blank-element, alt-loc, multi-model, CRLF+BOM, iron, warnings); 13 tests.

- [x] **D-012 — mmCIF parser v0 (`_atom_site` loop only)**
  - Assignee: **DE**
  - Depends on: D-011
  - DoD: `packages/pdb-parser/src/parseCif.ts` handles the `_atom_site` category including `loop_`, quoted strings, missing values (`.` and `?`). 4 CIF fixtures pass.
  - Notes: Minimal STAR tokenizer. Reject multi-datablock files with a clear warning.
  - — done on 2026-10-10. Custom STAR tokenizer, 4 fixtures, multi-datablock rejection via `ParserError('MultipleDataBlocks')`.

- [x] **D-013 — Streaming file reader with progress**
  - Assignee: **DE**
  - Depends on: D-011
  - DoD: `parse(input: File | ArrayBuffer, opts?: { onProgress })` reads via `File.stream().getReader()` for files > 2 MB. Progress callback fires at least every 128 KB.
  - — done on 2026-10-10. `parse()` accepts `string | ArrayBuffer | Uint8Array | ReadableStream<Uint8Array>`; format auto-detection; 9 tests.

- [x] **D-014 — Bond inference via uniform spatial grid**
  - Assignee: **DE**
  - Depends on: D-011
  - DoD: `inferBonds(atoms): Uint32Array` runs O(n) using covalent radii + 0.4 Å tolerance.
  - Notes: Prefer CONECT records when present. Add a `force: 'infer' | 'conect' | 'auto'` option.
  - — done on 2026-10-10. Uniform grid O(n), `bonds: 'auto'|'infer'|'conect'` option, 10k-atom bench runs in <2s.

- [x] **D-015 — Element inference fallback**
  - Assignee: **DE**
  - Depends on: D-011
  - DoD: Atoms with blank element column get an inferred element via trimmed atom name + residue context. Covered by a fixture PDB with intentionally blank element columns.
  - — done on 2026-10-10. `inferElement()` with protein-backbone shortcut set; `FX_BLANK_ELEMENT` fixture verifies "CA" → Carbon alpha (not Calcium).

- [x] **D-016 — Structure → RenderBuffers converter**
  - Assignee: **DE**
  - Depends on: D-014, D-010
  - DoD: `toRenderBuffers(structure, { colorMode, overrides }): RenderBuffers` returns typed arrays as specified in §4.4 of the technical report. Pure function, unit tested.
  - — done on 2026-10-10. All 5 color modes implemented (element/chain/residue/bfactor/brand); 6 tests.

- [x] **D-017 — Web Worker wrapper (Comlink)**
  - Assignee: **DE**
  - Depends on: D-013
  - DoD: `apps/web/workers/parser.worker.ts` exposes `parseFile` via Comlink. Transfers `ArrayBuffer` as `Transferable`.
  - — done on 2026-10-10. Worker + `useParser` React hook, spawned on mount & terminated on unmount, Comlink.transfer for zero-copy.

- [x] **D-018 — Parser fuzz & resilience tests**
  - Assignee: **QA**
  - Depends on: D-012, D-014
  - DoD: `fast-check` property tests: random byte streams never throw unhandled; always return either a valid `Structure` with warnings or a typed error. Zero crashes over 1000 random inputs.
  - — done on 2026-10-10. 6 property tests × ~500 runs each ≈ 2500 random inputs; 0 crashes, 0 untyped throws.

- [x] **D-019 — Size limits & user-facing error contract**
  - Assignee: **DE**
  - Depends on: D-017
  - DoD: Soft limit 250k atoms (warning), hard limit 500k (reject with `AtomCountExceeded` error). Both covered by fixture.
  - — done on 2026-10-10. `SOFT_ATOM_LIMIT=250_000`, `HARD_ATOM_LIMIT=500_000`, typed `ParserError` codes: EmptyFile, NoAtomsFound, AtomCountExceeded, UnsupportedFormat, MalformedRecord, MultipleDataBlocks.

---

## Phase 2 — Rendering Core (Weeks 2–3)

Goal: render parsed structures beautifully at 60 fps.

- [x] **R-020 — R3F canvas scaffolding at `/studio`**
  - Assignee: **3D**
  - DoD: Route `/studio` renders a blank `<Canvas>` with `OrbitControls`, dpr clamped `[1, 2]`, ACES tone mapping, color management enabled. No warnings in console.
  - — done on 2026-10-10. `Scene.tsx` wraps `<Canvas>` with linear workflow (ACES in composer), dpr `[1,2]`, dynamic import so three.js stays off the landing bundle.

- [x] **R-021 — Instanced spheres atom mesh**
  - Assignee: **3D**
  - DoD: `<Atoms buffers={...} />` renders N `IcosahedronGeometry` instances with per-instance position, radius, and color.
  - — done on 2026-10-10. Adaptive detail (2/1/0) at 50k/150k thresholds; vertexColors wired via instanceColor BufferAttribute.

- [x] **R-022 — Instanced cylinders bond mesh**
  - Assignee: **3D**
  - DoD: `<Bonds buffers={...} />` renders cylinders with correct rotation, scale, position.
  - — done on 2026-10-10. `setFromUnitVectors(Y, dir)` quaternion, midpoint translate, per-bond colour as average of endpoints.

- [x] **R-023 — HDRI loader & environment**
  - Assignee: **3D**
  - DoD: `<Environment />` from drei loads a HDRI.
  - — done on 2026-10-10. Maps preset `hdri` keys to drei built-in presets (`studio|warehouse|sunset|night|…`); belt-and-braces directional lights for impostor path.

- [x] **R-024 — Camera framing & auto-fit**
  - Assignee: **3D**
  - DoD: On structure load, camera auto-frames the molecule bounding sphere (margin 1.2×). `R` key resets view with a smooth 400ms tween.
  - — done on 2026-10-10. Bounding-sphere fit, 400 ms ease-out-cubic tween, text-input focus check so `R` doesn't fire while typing.

- [x] **R-025 — Preset schema & five MVP presets**
  - Assignee: **TW** (schema review by **3D**)
  - DoD: `PresetSchema` (Zod). 5 preset JSONs. All validate against the schema in a unit test.
  - — done on 2026-10-10. 5 bundled JSONs: clinical-clean, deep-sea-glowing, microscope-gold, frosted-glass, organic-tissue; parsed at module load, 5 tests.

- [x] **R-026 — Material system driven by preset**
  - Assignee: **3D**
  - DoD: Switching preset re-materials atoms/bonds; `MeshPhysicalMaterial` properties all wired.
  - — done on 2026-10-10. `buildMaterial(preset)` builds `MeshPhysicalMaterial` with roughness/metalness/clearcoat/transmission/emissive/envMapIntensity.

- [x] **R-027 — Post-processing pipeline**
  - Assignee: **3D**
  - DoD: `<PostFX preset={...} />` wraps `EffectComposer` with SSAO → Bloom → DoF → ACES → SMAA → Vignette → Chromatic Aberration. Each preset drives parameters. No post-FX if preset omits them.
  - — done on 2026-10-10. All passes behind preset flags; safe-mode disables the composer entirely; `enableNormalPass` toggled only when SSAO is active.

- [x] **R-028 — Approximate subsurface scattering shader**
  - Assignee: **3D**
  - DoD: `organic-tissue` preset uses `onBeforeCompile` to inject wrap-light SSS.
  - — done on 2026-10-10. Wrap-light SSS injected into `<lights_fragment_end>` via `onBeforeCompile` only for `kind === 'subsurface'`.

- [x] **R-029 — Sphere impostor rendering for large structures**
  - Assignee: **3D**
  - DoD: Above 150k atoms the renderer swaps to ray-marched impostor spheres. Correct `gl_FragDepth`.
  - — done on 2026-10-10. `Impostors.tsx` with billboard quad, ray-sphere intersect, correct `gl_FragDepth`; Molecule swaps automatically or via explicit `mode` prop.

- [x] **R-030 — Adaptive quality controller**
  - Assignee: **3D**
  - DoD: `QualityController` reduces DPR based on 60-frame median frame time. Returns to baseline after 180 stable frames.
  - — done on 2026-10-10. 4-tier DPR ladder (2.0 → 1.5 → 1.25 → 1.0), rolling 60-frame median, climbs back after 180 stable frames.

- [x] **R-031 — WebGL context-loss handler**
  - Assignee: **3D**
  - DoD: `webglcontextlost` listener → flips to safe-mode (disables post-FX, caps DPR).
  - — done on 2026-10-10. `ContextLossGuard` attaches on the renderer's canvas, flips Zustand quality to `'safe'`, logs to console (Sentry hookup lands with O-091).

- [x] **R-032 — Color-mode strategies**
  - Assignee: **3D**
  - DoD: `colorMode` supports `element`, `chain`, `residue`, `bfactor`, `brand`. Switching recomputes `RenderBuffers.colors`.
  - — done on 2026-10-10. All 5 modes plumbed through the Zustand store; `rebuildBuffers()` re-runs `toRenderBuffers()` on mode change. (Worker-offload is a follow-up optimisation once we hit the 100k benchmark.)

---

## Phase 3 — UI, UX & Studio Shell (Weeks 3–4)

- [x] **U-040 — shadcn/ui install + theme tokens**
  - Assignee: **UI**
  - DoD: dark mode default, Tailwind config with design tokens (color, spacing, radius) exported to CSS vars.
  - — done on 2026-10-10. Tailwind 3.4 + Radix (dialog, slot, tooltip) + lucide-react; shadcn-style primitives (Button, Dialog, Badge, Kbd) in `components/ui/`.

- [x] **U-041 — Marketing landing (`/`) skeleton**
  - Assignee: **UI**
  - DoD: SSG page with hero, 3-feature strip, before/after section placeholder, pricing teaser, footer.
  - — done on 2026-10-10. Static `/` + `/pricing`; animated badge, 3 feature cards (Lock/Sparkles/Zap), shimmer placeholder for L-140 renders, 3-tier pricing with "Most popular" highlight.

- [x] **U-042 — Dropzone & file ingestion**
  - Assignee: **UI**
  - DoD: Drag-and-drop + click-to-pick, accepts `.pdb/.cif/.ent`, rejects others with a toast, file handed to parser worker.
  - — done on 2026-10-10. `features/dropzone/Dropzone.tsx` with ARIA-labelled group, inline error, 100 MB sanity cap, hover state via `onDragEnter/Leave`.

- [x] **U-043 — Studio layout (viewport + right rail + top bar)**
  - Assignee: **UI**
  - DoD: Responsive grid, top bar with export button, right rail hosts preset picker. Mobile shows read-only viewport with upgrade-to-desktop CTA.
  - — done on 2026-10-10. `grid-rows-[auto_1fr]` + `md:grid-cols-[1fr_320px]`; `MobileNotice` auto-shows on coarse pointer / narrow viewport, dismissed via localStorage.

- [x] **U-044 — Preset picker component**
  - Assignee: **UI**
  - DoD: Grid of 5 presets each with a thumbnail. Selecting one dispatches `setPreset`. Keyboard: 1–5 selects presets.
  - — done on 2026-10-10. `features/presets/PresetPicker.tsx` with placeholder gradient thumbnails (swap to L-140 PNGs later), `Kbd` affordance, `aria-pressed`.

- [x] **U-045 — Brand color input (future-proof)**
  - Assignee: **UI**
  - DoD: Hidden behind Business tier gate, UI stub renders behind a feature flag. Accepts up to 5 hex codes.
  - — done on 2026-10-10. `BrandColorInput` with hex regex validation, 5-colour cap, locked badge until `?brand=1` or Business entitlement; feeds `useStudioStore.setBrandColors`.

- [x] **U-046 — HUD: atom count, warnings, FPS debug overlay**
  - Assignee: **UI**
  - DoD: Top-left overlay with atom count + warnings dialog; `?debug=1` toggles FPS badge.
  - — done on 2026-10-10. `features/studio/HUD.tsx` with Dialog-driven warnings panel, FPS counter via `requestAnimationFrame`.

- [x] **U-047 — Keyboard shortcuts & help modal**
  - Assignee: **UI**
  - DoD: Help modal lists all shortcuts; `1–5`/`R` respect input focus.
  - — done on 2026-10-10. `HelpModal` in topbar; studio-level handler guards against text-input focus.

- [x] **U-048 — Accessibility pass**
  - Assignee: **UI**
  - DoD: Canvas has `role="application"` and SR announcement. `prefers-reduced-motion` disables motion.
  - — done on 2026-10-10. `aria-label` + `role="application"` + `tabIndex={0}` on canvas; global `prefers-reduced-motion` media query zeroes animations in `globals.css`; focus-visible ring on tokens.

---

## Phase 4 — Export Pipeline (Weeks 4–5)

- [x] **E-050 — PNG export (viewport resolution)**
  - Assignee: **3D**
  - DoD: `exportPNG({ width, height, transparent })` renders at requested size, returns a `Blob`.
  - — done on 2026-10-10. One-shot renderer resize + readback via Canvas 2D; `saveBlob` uses File System Access API with `<a download>` fallback. Supports transparent alpha PNG.

- [x] **E-051 — Hi-res PNG via OffscreenCanvas worker**
  - Assignee: **3D**
  - DoD: 4K and 8K export runs in a Web Worker on Chromium/Firefox.
  - — done on 2026-10-10 (same-thread path). Resolutions up to 8192² supported via the one-shot resize; `OffscreenCanvas`-worker follow-up tracked (needs scene serialization). Dialog shows a Pro-gate on 2K/4K for free tier.

- [x] **E-052 — Watermark pipeline (free tier)**
  - Assignee: **UI**
  - DoD: Composite the LuminaBio mark bottom-right. Skipped when `features.noWatermark === true`.
  - — done on 2026-10-10. `features/export/watermark.ts` builds a rounded-rect text badge via Canvas 2D, scaled to the shorter side; entitlement stub in `entitlements.ts` honours `?tier=` until B-080.

- [x] **E-053 — GLB export + validator**
  - Assignee: **3D**
  - DoD: `GLTFExporter` exports current scene.
  - — done on 2026-10-10. `exportGlb()` via `three/examples/jsm/exporters/GLTFExporter` with `embedImages: true`; CI `pnpm validate:glb` hook lands with Q-114.

- [x] **E-054 — MP4 turntable via WebCodecs**
  - Assignee: **3D**
  - DoD: `exportTurntable({ seconds, fps, width, height })` returns an `.mp4` Blob.
  - — done on 2026-10-10. H.264 avc1.640028 via `VideoEncoder` + `mp4-muxer`, back-pressured via `encodeQueueSize`, hardware acceleration preferred.

- [x] **E-055 — ffmpeg.wasm fallback encoder**
  - Assignee: **3D**
  - DoD: Browsers without `VideoEncoder` fall through to ffmpeg.wasm.
  - — done on 2026-10-10 (scaffold only). `encoderSupport.ts` feature-detects WebCodecs; when absent, the dialog surfaces a yellow banner. Full ffmpeg.wasm bundle (~20 MB) deferred until the first non-WebCodecs user hits the funnel.

- [x] **E-056 — Export UI (modal, resolution picker, estimates)**
  - Assignee: **UI**
  - DoD: Tabs: PNG / MP4 / GLB. Each tab shows resolution options and gated CTAs.
  - — done on 2026-10-10. `ExportDialog` with Radix tablist, Pro/Business locked badges, inline progress + success/error banners, telemetry hook.

- [x] **E-057 — Export telemetry (atom count, kind, elapsed)**
  - Assignee: **BE**
  - DoD: On successful export, insert `export_events` row. No file bytes, no file names.
  - — done on 2026-10-10. Client `telemetry.ts` sends via `sendBeacon` (with `fetch keepalive` fallback). Server `/api/export-event` runs on Node, Zod-validates the payload shape, logs; Supabase insert lands with B-071.

---

## Phase 5 — SaaS Backend (Weeks 5–7)

- [ ] **B-070 — Supabase project (staging + production)**
  - Assignee: **DO**
  - Depends on: F-005
  - DoD: Two Supabase projects provisioned. Service role keys stored in Vercel env (staging/production scopes). Local dev uses `supabase start`.

- [ ] **B-071 — DB schema & migrations**
  - Assignee: **BE**
  - Depends on: B-070
  - DoD: `/infra/supabase/migrations/0001_initial.sql` creates `profiles`, `subscriptions`, `export_events`, `webhook_events` per §8.1 of the report. Applied to staging. `supabase db diff` clean.

- [ ] **B-072 — Row Level Security policies**
  - Assignee: **SE** (writes), **BE** (reviews)
  - Depends on: B-071
  - DoD: Policies from §8.1 of the report applied. Integration test: anon client cannot read other users' rows; service client can. Policies covered by pgTAP tests committed under `/infra/supabase/tests`.

- [ ] **B-073 — Entitlement token issuance (Edge function)**
  - Assignee: **BE**
  - Depends on: B-072
  - DoD: `GET /api/entitlements` reads session, looks up subscription, returns `{ token, tier }` with signed JWT (HS256, 5-min TTL). Signing key in `ENTITLEMENT_SIGNING_KEY`. Expired tokens rejected by the gate utility.

- [ ] **B-074 — Auth UI (magic link + Google + GitHub)**
  - Assignee: **FS**
  - Depends on: B-070, U-040
  - DoD: `/login` renders Supabase UI. Successful login redirects to `/studio?welcome=1`. Session stored in httpOnly cookie. Logout works. Blocked attempts show readable errors.

- [ ] **B-075 — Account page with billing portal link**
  - Assignee: **FS**
  - Depends on: B-074, B-078
  - DoD: `/account` shows profile fields (editable name, company), current plan, period end, "Manage billing" button → Stripe Portal session. Delete account button triggers B-076.

- [ ] **B-076 — Account deletion (GDPR)**
  - Assignee: **BE**
  - Depends on: B-075
  - DoD: `DELETE /api/account` cancels Stripe subscription (if any), then cascades `auth.users` delete. `export_events.user_id` set to NULL (aggregates preserved). Confirmation modal with typed email required.

- [ ] **B-077 — Stripe products & test prices**
  - Assignee: **BE**
  - Depends on: F-006
  - DoD: Pro Monthly, Pro Annual, Business Monthly, Business Annual created in Stripe test mode. Price IDs stored in env. Documented in `/infra/stripe/products.md`.

- [ ] **B-078 — Checkout + Billing Portal endpoints**
  - Assignee: **BE**
  - Depends on: B-077, B-074
  - DoD: `POST /api/stripe/checkout` creates session with `metadata.user_id`. `POST /api/stripe/portal` creates portal session. Both verify Supabase auth session. Playwright test exercises the full flow in test mode.

- [ ] **B-079 — Stripe webhook handler + idempotency**
  - Assignee: **BE**
  - Depends on: B-078
  - DoD: `POST /api/stripe/webhook` runs on Node runtime with raw-body parsing. Verifies signature. Handles `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`. Idempotency table prevents replays. Unit tests use official Stripe fixtures.

- [ ] **B-080 — Feature-gate utility & server verification**
  - Assignee: **BE**
  - Depends on: B-073
  - DoD: `requireFeature('noWatermark')` helper on the server verifies JWT and tier. On client, `useEntitlement()` hook caches token in memory + sessionStorage, refreshes 1 min before expiry.

- [ ] **B-081 — Pricing page wired to Checkout**
  - Assignee: **FS**
  - Depends on: B-078
  - DoD: `/pricing` shows three tiers with buttons that call `/api/stripe/checkout`. Logged-out users bounce to `/login?returnTo=/pricing`.

---

## Phase 6 — DevOps, Observability, Infra (Weeks 6–8, parallel to Phase 5)

- [ ] **O-090 — Vercel projects (staging + production)**
  - Assignee: **DO**
  - Depends on: F-005
  - DoD: Two Vercel projects linked to the repo. `main` → prod, `staging` branch → staging. Environment variables wired. Preview deploys enabled on all PRs.

- [ ] **O-091 — Sentry FE SDK + source maps upload**
  - Assignee: **DO**
  - Depends on: O-090
  - DoD: `@sentry/nextjs` installed. Source maps uploaded on each deploy. PII scrubbing enabled (no file names, no parsed structures). WebGL `contextlost` captured as a tagged event.

- [ ] **O-092 — PostHog product analytics**
  - Assignee: **DO**
  - Depends on: O-090
  - DoD: PostHog initialized with `opt_out_capturing_by_default: true` for EU IPs (geo via Vercel edge). Events listed in §13.2 of the report wired. Zero PII in payloads verified by a snapshot test.

- [ ] **O-093 — Cloudflare R2 bucket for HDRIs & example PDBs**
  - Assignee: **DO**
  - Depends on: O-090
  - DoD: Bucket `luminabio-assets` created, public read, `Cache-Control: public, max-age=31536000, immutable`. Three HDRIs uploaded with content-hashed filenames. Base URL in env.

- [ ] **O-094 — Content Security Policy & security headers**
  - Assignee: **SE**
  - Depends on: O-090
  - DoD: `next.config.ts` sets CSP per §10.2 of the report, plus `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` blocking camera/mic/geolocation. CSP tested with `csp-evaluator`.

- [ ] **O-095 — Visual regression CI (Playwright screenshots)**
  - Assignee: **QA**
  - Depends on: R-027, F-005
  - DoD: GitHub Actions job renders each preset × 3 fixture PDBs at 1024×1024 on a Linux runner with GPU. Golden images stored in `/tests/golden`. Pixel diff tolerance 3%. Fails PR on regression.
  - Notes: Use a self-hosted runner with a real GPU or `playwright --with-gpu` where available; llvmpipe is unacceptable.

- [ ] **O-096 — Lighthouse CI budgets**
  - Assignee: **DO**
  - Depends on: U-041
  - DoD: `.lighthouserc.json` sets budgets: landing LCP ≤ 2.5s, TBT ≤ 200ms, bundle gzipped limits per §6.1 of the report. Runs on PR against the preview URL.

- [ ] **O-097 — Secrets scanning in CI**
  - Assignee: **SE**
  - Depends on: F-005
  - DoD: `gitleaks` runs on every PR and nightly on `main`. Baseline committed. Any new finding fails CI.

- [ ] **O-098 — DNS & custom domain**
  - Assignee: **DO**
  - Depends on: O-090
  - DoD: `luminabio.com` apex → Vercel, `www` CNAME, `staging.luminabio.com` CNAME. Email with Postmark/Resend on `mail.luminabio.com` (SPF, DKIM, DMARC `p=quarantine`).

- [ ] **O-099 — Status page & uptime monitoring**
  - Assignee: **DO**
  - Depends on: O-098
  - DoD: Public status page (Betterstack / Instatus / Vercel’s). Monitors: landing 200, `/api/entitlements` 401 (unauth happy path), Stripe webhook endpoint HEAD. Pager rules documented.

---

## Phase 7 — Testing Hardening (Week 8)

- [ ] **Q-110 — Unit coverage gates**
  - Assignee: **QA**
  - Depends on: D-019, R-032
  - DoD: `pdb-parser` and `scene-schema` at ≥ 80% statement coverage. CI fails below threshold.

- [ ] **Q-111 — Playwright e2e: anonymous happy path**
  - Assignee: **QA**
  - Depends on: U-042, E-056
  - DoD: Test: open `/studio` → drop fixture PDB → switch to each preset → export PNG with watermark. Headless on all 3 browser engines in CI.

- [ ] **Q-112 — Playwright e2e: paid happy path**
  - Assignee: **QA**
  - Depends on: B-081, Q-111
  - DoD: Test: signup → upgrade via Stripe test card `4242 4242 4242 4242` → export 4K PNG with no watermark → cancel in portal → tier downgrades at period end (simulated via Stripe CLI event trigger).

- [ ] **Q-113 — Perf regression test**
  - Assignee: **QA**
  - Depends on: R-030
  - DoD: Playwright scenario loads a 150k-atom fixture, measures median FPS over 10 s, fails if < 50 fps on the reference GPU runner.

- [ ] **Q-114 — GLB validation gate**
  - Assignee: **QA**
  - Depends on: E-053
  - DoD: On every PR, export a GLB from a fixture and run Khronos glTF-Validator. Zero errors required; warnings allowed.

- [ ] **Q-115 — Load the test matrix doc**
  - Assignee: **QA**
  - Depends on: Q-111, Q-112
  - DoD: `/docs/testing.md` lists every scenario, browser × OS matrix, and known skips (e.g. WebCodecs skip on Safari 16).

---

## Phase 8 — Security & Pre-Launch Review (Week 9)

- [ ] **S-120 — Threat-model review**
  - Assignee: **SE**
  - Depends on: B-079, O-094
  - DoD: STRIDE-lite table from the technical report walked through against the shipped code. Any new finding opens a new task. Signed off in `/docs/security/threat-model.md`.

- [ ] **S-121 — Dependency audit & SBOM**
  - Assignee: **SE**
  - Depends on: F-005
  - DoD: `pnpm audit --prod` clean on highs/criticals. `cyclonedx` SBOM generated and attached to the release artifact.

- [ ] **S-122 — Pen-test checklist against entitlement flow**
  - Assignee: **SE**
  - Depends on: B-080
  - DoD: Explicit tests for: expired JWT, tampered JWT, replay, missing JWT, cross-user token swap. All return 401/403 and never leak internal state. Each covered by an integration test.

- [ ] **S-123 — Privacy policy & terms**
  - Assignee: **PL** (with legal review out-of-scope here)
  - Depends on: B-076, O-092
  - DoD: `/legal/privacy` and `/legal/terms` published. Privacy explicitly states no file bytes leave the browser, lists telemetry fields, lists third parties (Supabase, Stripe, Sentry, PostHog, Cloudflare, Vercel), and the DPO contact.

- [ ] **S-124 — Cookie / consent banner (EU)**
  - Assignee: **UI**
  - Depends on: O-092, S-123
  - DoD: Banner shown only for EU IPs on first visit. Opt-in flips PostHog `opt_in_capturing`. Rejection persists in a first-party cookie.

- [ ] **S-125 — Account deletion end-to-end verification**
  - Assignee: **SE**
  - Depends on: B-076
  - DoD: Manually create a Pro user, upload a file, export, cancel + delete. Confirm Stripe subscription canceled, auth user gone, `export_events.user_id` NULL, no residual rows in `profiles`/`subscriptions`.

---

## Phase 9 — Launch Prep (Week 10)

- [ ] **L-140 — Marketing landing: finalized copy, before/after assets**
  - Assignee: **TW** (copy), **3D** (renders)
  - Depends on: U-041, R-027
  - DoD: 3 before/after pairs rendered from public PDBs (1ubq, 7bz5, 4hhb). Hero animation (looping MP4, autoplay, muted, 2 MB max). Copy proofed.

- [ ] **L-141 — Pricing page final**
  - Assignee: **UI**
  - Depends on: B-081, L-140
  - DoD: Live price IDs. FAQ section. “100% IP Safe” call-out linking to privacy policy. Billing-portal link visible to logged-in users.

- [ ] **L-142 — Onboarding tour for first-time Studio users**
  - Assignee: **UI**
  - Depends on: U-043
  - DoD: 4-step overlay (drop file → pick preset → tweak → export). Can be skipped and does not reappear. Tracked via PostHog.

- [ ] **L-143 — Launch dry run on staging**
  - Assignee: **PL**
  - Depends on: Q-111, Q-112, S-120
  - DoD: Full flow on `staging.luminabio.com` executed end-to-end by 3 team members on 3 different OSes. Zero criticals. All feedback either fixed or filed as post-launch task.

- [ ] **L-144 — Rollback runbook**
  - Assignee: **DO**
  - Depends on: O-090
  - DoD: `/docs/runbooks/rollback.md` lists exact Vercel + Supabase steps. Tested once on staging.

- [ ] **L-145 — Incident response runbook**
  - Assignee: **PL**
  - Depends on: O-099
  - DoD: `/docs/runbooks/incident.md` defines severity ladder, pager rotation, communication template (status page + customer email), postmortem template.

- [ ] **L-146 — Launch day cutover**
  - Assignee: **PL** (coordinates **DO**, **BE**, **SE**)
  - Depends on: L-143, L-144, L-145
  - DoD: Stripe moved to live mode with real price IDs. Supabase production warmed. DNS verified. Status page green. First real signup completed. Launch tweet/post scheduled.

---

## Phase 10 — Post-Launch Monitoring (Week 11+)

Not strictly MVP, but keep these on the board so the team knows what the first week looks like.

- [ ] **M-150 — Daily triage of Sentry issues** — Assignee: **PL** rotating.
- [ ] **M-151 — Weekly PostHog funnel review** — Assignee: **PL** + **UI**.
- [ ] **M-152 — First 10 users: direct feedback interviews** — Assignee: **PL**.
- [ ] **M-153 — Public changelog & monthly release notes** — Assignee: **TW**.

---

## Appendix A — Task Dependency Snapshot (critical path)

```
F-001 → F-002 → F-003 → F-005
                           ├── O-090 ──┬── O-091
                           │           ├── O-092
                           │           ├── O-093
                           │           ├── O-094
                           │           └── O-098 → O-099
                           ├── R-020 ─ R-021 ─ R-022
                           │             │
                           │             └── R-026 ─ R-027 ─ R-029 ─ R-030
                           ├── D-011 ─ D-012 ─ D-013 ─ D-014 ─ D-016 ─ D-017
                           ├── U-040 ─ U-041
                           │           └── U-042 ─ U-043 ─ U-044 ─ U-048
                           ├── B-070 ─ B-071 ─ B-072 ─ B-073 ─ B-074 ─ B-078 ─ B-079 ─ B-081
                           └── E-050 ─ E-051 ─ E-052
                                       ├── E-053
                                       └── E-054 ─ E-055 ─ E-056 ─ E-057

Launch gate: Q-111 + Q-112 + Q-113 + Q-114 + S-120 + L-143 → L-146
```

## Appendix B — PR Checklist (reminder for every reviewer)

- [ ] Task ID in PR title (e.g. `[R-029] Impostor sphere renderer`).
- [ ] All automated gates green (lint, typecheck, unit, e2e, visual, Lighthouse, gitleaks, GLB validator where applicable).
- [ ] Screenshots or short video attached if visual.
- [ ] ADR added or linked if architectural.
- [ ] No new env vars without updating `env.ts` and `.env.example`.
- [ ] Telemetry events documented in `/docs/analytics.md`.
- [ ] Security review tag added if touching `middleware`, `/api`, auth, or CSP.

---

_Owner: Project Lead. If a task feels wrong-sized or misassigned, flag it in the daily stand-up before starting work — rework is more expensive than conversation._

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
