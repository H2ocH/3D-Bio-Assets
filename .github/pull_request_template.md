<!--
Title convention: `[TASK-ID] short imperative summary`
Example: `[R-029] Impostor sphere renderer`
-->

## Summary

<!-- 1–3 bullets. The why, not the what. -->

## Task ID

Closes: `F-000` <!-- replace with the task from luminabio_mvp_task_plan.md -->

## Checklist

- [ ] CI green (lint, typecheck, unit, build)
- [ ] Screenshots or short video attached if visual
- [ ] ADR added or linked if architectural (`/docs/adr/NNNN-*.md`)
- [ ] No new env vars without updating `apps/web/env/*` and `.env.example`
- [ ] Telemetry events documented in `/docs/analytics.md`
- [ ] Security review tag added if touching `middleware`, `/api`, auth, or CSP
- [ ] Visual regression reviewed (if preset/material/post-FX)
- [ ] Bundle budget respected (if touching `/studio`)

## Test plan

<!-- How did you verify this works? -->
