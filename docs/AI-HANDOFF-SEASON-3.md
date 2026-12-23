# AI handoff — Arcana and IdleArc Season 3

**Updated:** 2026-12-23  
**Repository:** `fytchx/Arcana-lite`  
**Default branch:** `main`

Read [START-HERE.md](../START-HERE.md) first, then [README.md](../README.md) and [the current Build Plan](BUILD-PLAN.md). This handoff provides architecture and Season 3 guide context; it does not override the current product direction in START-HERE or BUILD-PLAN.

## 1. Product and repository boundaries

Arcana is a public, static, mobile-first IdleArc companion hosted on GitHub Pages. It is separate from the larger private Arcana Next website.

Active tools:
- Pathfinder.
- Item Upgrade Calculator.
- Build Planner.

Pathfinder and Item Upgrade Calculator have separate homepage actions but share one destination page with separate tabs. Build Planner is independent and must remain unchanged during Pathfinder/Upgrade Calculator restoration.

Season 3 guides and static reference pages remain part of the site. They are not substitutes for the tools.

No accounts, authentication, database, private profile store, Railway service or runtime authenticated game API is part of Arcana Lite. Keep the site browser-side and use reviewed, sanitized static datasets.

## 2. Architecture

- `index.html` — home entry point.
- `registry.js` — page and category registry.
- `core/` — shared shell, UI helpers, Markdown rendering and design tokens.
- `tools/pathfinder/` — shared Pathfinder / Item Upgrade Calculator destination.
- `tools/build-planner/` — existing Build Planner.
- `guides/` — Markdown guide pages.
- `info/` — static reference pages.
- `data/` — versioned static datasets.
- `assets/` — artwork and icons.
- `tests/` and `scripts/check.mjs` — validation.

Inspect current main before relying on any historical file list or implementation description.

## 3. IdleArc sources and evidence

The private repository `fytchx/IdleArc-Hub` is the central game knowledge base. For substantial IdleArc work:
1. Retrieve Hub `START-HERE.md`.
2. Read `context/PROJECT-STATE.md` and `CATALOG.md`.
3. Locate the relevant verified dataset or raw intake.
4. Check current official game sources where freshness matters.
5. Preserve exact source version, capture date and coverage.

If Hub access is unavailable, state that limitation. Do not invent values or use public web search as a substitute for private source records.

Keep these categories distinct:
- Verified game data.
- Owner-confirmed values.
- Player-tested observations.
- Derived calculations.
- Estimates/hypotheses.
- Raw sources awaiting review.

A formula that matches a few examples is not verified until it reproduces independent, held-out observations.

## 4. Season 3 reference

The current Season 3 mechanics snapshot and caveats are documented in [SEASON-3-REFERENCE.md](SEASON-3-REFERENCE.md) and the dated API/mechanics capture files. Check the latest official source before calling a value current. Do not silently promote an old capture, estimate or player strategy into verified data.

Guide writing should:
- Answer the reader's immediate question early.
- Stay concise and useful on a phone.
- Separate official facts from player strategy and theory.
- Preserve the owner's direct player-guide voice.
- Avoid invented rankings, skill allocations or mechanics.
- Link only to existing, verified internal routes.

## 5. Development and release

The owner has directed that the current restoration work proceed directly on `main`; do not create a feature branch or PR for this work. Keep commits focused and inspect current files before editing.

Run `npm test` and `npm run check`. Test the actual affected browser flow on Android/mobile widths.

A push to main may trigger GitHub Pages deployment. Verify the matching workflow/deployment before claiming the site is live. This repository's authorization does not extend to private Arcana Next, Railway or Fandom.

## 6. Immediate task boundary

The active implementation task is restoring the shared Upgrade Tools destination:
- Separate Pathfinder and Item Upgrade Calculator homepage actions.
- Shared page with separate tabs.
- Original single-item Pathfinder progression controls.
- Quantity-based calculator for 1–11 identical items.
- Existing confirmed material values and defensible scenario calculations.
- Remove legacy Route, Lookup, owned-material, shortfall, Forge JSON and multi-slot Pathfinder behavior.

Do not modify Build Planner during this restoration. Do not introduce accounts, private data storage, new frameworks or backend dependencies.
