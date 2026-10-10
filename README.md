# LuminaBio

Cinematic 3D visuals of molecules — rendered 100% in the browser.
No PDB bytes ever leave your machine.

> **Status:** Phase 0 (Foundations). See [luminabio_mvp_task_plan.md](./luminabio_mvp_task_plan.md) for the full roadmap and task board.

## Prerequisites

| Tool    | Version                         |
| ------- | ------------------------------- |
| Node.js | 20 LTS (see [.nvmrc](./.nvmrc)) |
| pnpm    | 9.x                             |
| Git     | 2.40+                           |
| OS      | Windows 10/11, macOS 12+, Linux |

On a fresh Windows machine:

```powershell
# install Node 20 LTS (use fnm, nvm-windows, or the official MSI)
npm install -g pnpm@9
```

## First-time setup

```bash
git clone <this-repo> luminabio
cd luminabio
pnpm install
cp .env.example .env.local
pnpm dev
```

Open <http://localhost:3000>.

## Workspace layout

```
apps/
  web/                 Next.js 14 (App Router) — landing + Studio
packages/
  pdb-parser/          Isomorphic PDB/CIF parser (zero-DOM)
  scene-schema/        Zod schemas for presets and shared types
  ui/                  Shared React component library
docs/
  adr/                 Architecture Decision Records
```

## Everyday scripts

| Script              | What it does                          |
| ------------------- | ------------------------------------- |
| `pnpm dev`          | Start the Next.js dev server on :3000 |
| `pnpm build`        | Build every package then the web app  |
| `pnpm lint`         | ESLint across all workspaces          |
| `pnpm typecheck`    | `tsc --noEmit` on every package       |
| `pnpm test`         | Vitest in every package               |
| `pnpm format`       | Prettier write                        |
| `pnpm format:check` | Prettier check (used in CI)           |

## Commit convention

[Conventional Commits](https://www.conventionalcommits.org/):

```
feat(studio): drop zone accepts .cif
fix(parser): handle blank element column
docs(adr): add 0002 webcodecs decision
```

Enforced by `commitlint` on `commit-msg`. Branch names: `feat/<task-id>-slug`, e.g. `feat/F-002-pnpm-workspace`.

## Troubleshooting

- **`pnpm` not found** — run `npm install -g pnpm@9`.
- **Node version mismatch** — `nvm use` or `fnm use` (reads `.nvmrc`).
- **Husky hook didn't run** — delete `.git/hooks`, run `pnpm install` again.
- **Windows line-ending warnings** — repo pins `eol=lf` via `.gitattributes`; configure your editor accordingly.

## Where to look next

- [luminabio_saas_blueprint.md](./luminabio_saas_blueprint.md) — the product brief.
- [luminabio_technical_report.md](./luminabio_technical_report.md) — the full technical reference.
- [luminabio_mvp_task_plan.md](./luminabio_mvp_task_plan.md) — the ordered task board.
- [docs/adr/](./docs/adr/) — architecture decisions.
