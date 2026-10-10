# ADR 0001 — Technology Stack Baseline

- **Status:** Accepted
- **Date:** 2026-10-10
- **Decider:** Project Lead
- **Task:** F-008

## Context

LuminaBio ships cinematic 3D visuals of molecules with a hard constraint: **no PDB bytes leave the browser**. That constraint drives the entire architecture — the server exists only for auth, billing, entitlement issuance, and static-asset delivery.

We need a stack that is:

1. Client-heavy, with a mature WebGL ecosystem.
2. Cheap at MVP scale (<$150/mo infra at 1k MAU).
3. Fast to iterate on, with strong types and visual-regression testing.
4. Operable by a small team.

## Decision

| Layer              | Choice                                                     |
| ------------------ | ---------------------------------------------------------- |
| Language           | TypeScript 5.5 (strict)                                    |
| App framework      | Next.js 14 (App Router)                                    |
| 3D                 | three.js 0.160 + React Three Fiber + drei + postprocessing |
| State              | Zustand + Immer                                            |
| UI                 | shadcn/ui over Radix + Tailwind CSS                        |
| Forms / validation | React Hook Form + Zod                                      |
| Auth / DB          | Supabase (Postgres + Auth) with Row Level Security         |
| Payments           | Stripe Checkout + Billing Portal + Webhooks                |
| Worker transport   | Comlink                                                    |
| Video encode       | WebCodecs (hw accelerated) with ffmpeg.wasm fallback       |
| Static assets      | Cloudflare R2 (public, CDN-cached)                         |
| Hosting            | Vercel (Next.js edge + static)                             |
| Observability      | Sentry (errors), PostHog (product), Vercel Analytics       |
| Package manager    | pnpm 9 (workspaces)                                        |
| CI/CD              | GitHub Actions → Vercel                                    |
| Testing            | Vitest (unit), Playwright (e2e), screenshot diff (visual)  |

## Consequences

### Positive

- Browser does the heavy lifting, so compute cost scales with the user's own hardware.
- Vercel + Supabase + Stripe = three vendors, three bills, well-understood.
- Zod schemas live in a shared package (`@luminabio/scene-schema`) and type both client and server.
- Monorepo via pnpm workspaces keeps the parser/schema/UI reusable in a future CLI.

### Negative

- WebGL quirks across GPUs (Intel iGPU shader bugs, Safari color-space oddities) → need a safe-mode fallback and visual regression against real hardware.
- Three.js has frequent breaking changes; we pin to a known-good version and gate upgrades on visual regression.
- Vercel pricing scales with bandwidth; large HDRIs must live on R2, not /public.
- Supabase RLS is powerful but easy to misconfigure — mandatory pgTAP tests on policies.

## Alternatives considered

- **SvelteKit** — Smaller bundles, but a smaller R3F equivalent and fewer senior engineers available.
- **Native WebGPU-first renderer** — Would be faster but Safari support is still catching up as of 2026-Q4; keep behind a flag.
- **Firebase** — Simpler but weaker Postgres story (no SQL joins, no RLS).
- **Self-hosted Postgres + Clerk** — More moving parts for no clear MVP win.

## Follow-ups

- ADR 0002: Rendering strategy (impostor vs. instanced-mesh) once R-029 is designed.
- ADR 0003: Video encoding fallback matrix once E-055 is sized.
