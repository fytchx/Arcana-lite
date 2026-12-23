# Arcana

A lightweight, mobile-first companion site for IdleArc. Arcana Lite is a static GitHub Pages project: no accounts, database, application backend, or runtime dependency on private capture services.

## What is in the project

### Tools
- **Pathfinder** — the original single-item upgrade progression interface.
- **Item Upgrade Calculator** — calculate materials for 1–11 identical items sharing the same starting and target progression.
- **Build Planner** — the existing Season 3 build tool for Skills, Star Map, Pets and Trinkets, including local saving and share/import.

Pathfinder and Item Upgrade Calculator have separate buttons on the homepage but open the same destination page, where each has its own tab. The Build Planner remains a separate tool. Its existing behavior is outside the current Pathfinder restoration and must not be changed as part of that work.

### Guides and reference
Season 3 guides and static reference pages remain separate from the tools. The hidden `starting-a-new-season` entry is a draft/reference entry, not an additional featured guide.

## Start here

- [START-HERE.md](START-HERE.md) — required orientation and current project boundaries.
- [AI Project Instructions](docs/AI-PROJECT-INSTRUCTIONS.md) — mandatory operating contract for AI assistants and contributors.
- [Build Plan](docs/BUILD-PLAN.md) — authoritative product direction and restoration sequence.
- [Season 3 AI handoff](docs/AI-HANDOFF-SEASON-3.md) — site architecture, source discipline and guide context.
- [Season 3 reference](docs/SEASON-3-REFERENCE.md) — mechanics, provenance and known caveats.
- [Development notes](docs/BRANCH-AND-RELEASE-PROCESS.md) — practical checks and release boundaries.

## Repository layout

- `index.html`, `registry.js` — static entry point and page registry.
- `core/` — shared shell, UI helpers and styles.
- `tools/` — browser-side tools.
- `guides/`, `info/` — guide and reference pages.
- `data/` — versioned static datasets.
- `assets/` — Arcana artwork and icons.
- `tests/`, `scripts/` — automated tests and repository checks.

## Local development

```bash
npm install
npm run dev
```

Run validation before committing:

```bash
npm test
npm run check
```

The site is designed for Android/mobile browsers first. Check the affected flow at phone width, not only in automated tests.

## Data standards

Keep these categories distinct:
- **Verified game data** — matched to an official source or capture.
- **Derived calculation** — deterministic output from documented inputs and formula.
- **Player-tested / owner-reported** — observed or supplied, not independently verified.
- **Estimate** — modeled or projected, not the exact server implementation.
- **Raw source** — preserved but not yet reviewed.

Never invent a missing recipe, monster mapping, pity boundary, refund rule or game value. Record the gap instead.

## Working on main

The owner has directed that the current restoration work be done directly on `main`. Do not create a feature branch or PR for this work. Read START-HERE.md and the Build Plan before editing. A passing check does not by itself authorize a merge or unrelated release action.

Arcana Lite is independent from the private Arcana Next website and the Fandom wiki. Changes here do not authorize edits or deployments to either.
