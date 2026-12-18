# Data

This folder is the single home for raw, verified, and estimated IdleArc data that powers Arcana Lite tools and guides.

## Trust labels

Use one of these labels in every dataset's `_meta.trust` field:

- `config` — Read straight from the game's own config/client for that version.
- `verified` — Confirmed by hand from live in-game tests or official patch notes/planners.
- `estimated` — Fitted from screenshots or player reports. Close, not exact.
- `model` — Derived interpretation of how game values combine. Plausible, not confirmed.

## Conventions

- Keep **Seasonal** and **Permanent** data separate—never assume curves or rewards match across realms.
- Record the exact capture date (`YYYY-MM-DD`) and source (e.g., official patch notes, planner revision, client version, or screenshot batch).
- When a new season or patch supersedes a file, copy the old file into `archive/` before overwriting or removing it.
- Start new datasets from `data/_template.json`.

## Planned Season 3 datasets

- `ml-xp.json` — Verified Seasonal ML XP curve (post-2026-12-18 launch).
- `upgrade-costs.json` — Slot/item upgrade recipes (gated on reviewing the October 17 workbook + Season 3 Forge verification).
- `pathfinder.json` — Biome/material-first upgrade path data.
