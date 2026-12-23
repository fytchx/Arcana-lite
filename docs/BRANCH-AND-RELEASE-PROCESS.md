# Arcana — Development Notes

These notes are practical context for contributors and AI tools. The owner controls scope and releases.

## Current repository

- `main` is the source of truth and the working branch for the current restoration.
- The owner has explicitly directed that current work proceed directly on `main`. Do not create feature branches, staging branches or PRs for this task.
- The repository is a static, mobile-first companion site. Keep tools browser-only; no accounts, database, private profile storage or runtime authenticated game API.
- The current architecture uses `registry.js`, the shared `core/` shell, and independent pages under `tools/`, `info/` and `guides/`.
- The old `test` branch is based on an earlier architecture and has diverged. Do not use it.
- Pathfinder and Item Upgrade Calculator share one destination with separate tabs and separate homepage actions. Build Planner remains separate and untouched during upgrade-tool restoration.

## Before changing a tool or guide

- Read `START-HERE.md`, `README.md` and `docs/BUILD-PLAN.md`.
- Check `fytchx/IdleArc-Hub`: START-HERE.md, context/PROJECT-STATE.md, CATALOG.md, then the relevant verified data and raw intake.
- Inspect current source and tests before relying on historical notes.
- Keep verified game data, owner-confirmed values, player-tested observations, derived calculations and estimates distinct.
- Do not invent missing values, recipes, monster mappings, pity boundaries, refund rules or formulas.
- Keep raw captures and private identifiers out of the public repository. Export only reviewed, sanitized static data.
- Do not modify Build Planner as part of Pathfinder/Upgrade Calculator restoration.

## Checks and mobile QA

Run:

```bash
npm test
npm run check
```

Then test the affected browser flow at phone width. Check the actual selectors, tabs, calculations, share/import compatibility where relevant, touch targets and horizontal overflow. A passing automated check does not replace browser QA.

## Main and release boundary

- Commit focused, reviewed changes directly to `main` as the owner requested.
- Do not create a PR or switch to a feature branch for this restoration.
- A push to `main` may trigger GitHub Pages deployment. Check the matching workflow/deployment before claiming the public site updated successfully.
- Do not modify or deploy private Arcana Next, change Railway data, or publish Fandom edits as part of Arcana Lite work.
