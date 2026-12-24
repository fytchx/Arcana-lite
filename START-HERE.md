# START HERE — Arcana

**Repository:** `fytchx/Arcana-lite`  
**Default branch:** `main`  
**Updated:** 2026-12-23  
**Purpose:** authoritative orientation for AI sessions and contributors. Read this before changing code or data.

## Mandatory AI project instructions

Before substantial work, read [docs/AI-PROJECT-INSTRUCTIONS.md](docs/AI-PROJECT-INSTRUCTIONS.md). It defines the Arcana Lite project boundary, mandatory IdleArc-Hub research sequence, evidence labels, Build Planner preservation boundary, repository authorization rules and validation expectations.

## 1. Current product direction

Arcana is a lightweight, static, mobile-first companion site for IdleArc. The current product includes:

1. **Pathfinder** — restore the original single-item progression experience.
2. **Item Upgrade Calculator** — a separate quantity-based calculator for 1–11 identical items.
3. **Build Planner** — the existing Skills, Star Map, Pets and Trinkets planner.

Pathfinder and Item Upgrade Calculator are **two separate homepage buttons** that open the **same destination page**, with separate Pathfinder and Upgrade Calculator tabs. They are complementary tools, not one combined workflow.

Build Planner remains a separate homepage tool. Its existing implementation, data, local persistence and share/import behavior are to remain untouched during the Pathfinder/Upgrade Calculator restoration. Do not redesign or rewrite it as part of that task.

Season 3 guides and static reference pages remain part of the site. They are distinct from tools. The old *Starting Season 3* guide now lives in `archive/` (merged into the Season 3 Guide).

The previous December 23 Hub statement that Arcana Lite has no tools is superseded. It was incorrect and must not be used to scope future work.

## 2. Required reading

1. `README.md` — repository overview and local commands.
2. `docs/BUILD-PLAN.md` — authoritative tool behavior, data requirements and restoration order.
3. `registry.js` — current page registry and homepage metadata.
4. `docs/AI-HANDOFF-SEASON-3.md` — architecture, guide context and source discipline.
5. `docs/SEASON-3-REFERENCE.md` and the relevant current data files when working on game mechanics.
6. Private `fytchx/IdleArc-Hub`: read `START-HERE.md`, then `context/PROJECT-STATE.md`, `CATALOG.md`, and relevant verified data/intake files before substantial IdleArc work.

If the Hub cannot be accessed, say so. Do not guess or substitute public web searches for private source material.

## 3. Repository architecture

- `index.html` — home entry point.
- `registry.js` — categories, page IDs, paths, titles, blurbs and visibility.
- `core/` — shared shell, UI helpers, tokens and styles.
- `tools/pathfinder/` — shared destination for the Pathfinder and Item Upgrade Calculator tabs.
- `tools/build-planner/` — existing Build Planner; preserve it during upgrade-tool restoration.
- `tools/pet-planner/` — paused Pet Calculator (listed as coming soon; not working yet).
- ML XP calculator — retired 2026-12-23 (Season 2 curve, hand-gathered from 40+ players, changed in Season 3); kept in `archive/tools/ml-xp-s2/`.
- `guides/`, `info/` — guide and reference pages.
- `data/` — static, versioned game and planner data.
- `assets/` — Arcana UI artwork and game assets.
- `tests/` — automated tests.
- `scripts/check.mjs` — repository structure/registry checks.

The site is static and browser-side. No accounts, server-side user profiles, database, Railway dependency, or authenticated runtime API calls are part of the product. Do not reintroduce account or private user-data features.

## 4. Upgrade Tools: locked behavior

### Pathfinder
Restore the original single-item progression interface:
- Rarity selector.
- Rank selector.
- Awakened checkbox.
- Awakening selector when Awakened is enabled.
- Horizontal rank slider.
- Per-step material requirements, with biome/monster context.

Keep the original Pathfinder purpose: inspect one item's progression. Do not turn it into the multi-item planner.

### Item Upgrade Calculator
A separate tab on the same destination:
- One shared starting progression.
- One shared target progression.
- Quantity from 1 through 11 identical items.
- Compact material results grouped by biome and monster.

Keep the setup small. Do not add per-slot forms, item-name selection, owned-material entry, shortfall tracking, route planning, lookup mode or Forge JSON import.

### Shared calculation/data rules
- No gold costs or totals in either tool.
- Preserve the confirmed Season 2 material schedule.
- Preserve recipe-specific success chance and pity attempt data where supported.
- Keep Lowest / Expected / Highest results; do not remove them merely to simplify the interface.
- Expected and Highest must only be shown when the relevant recipe inputs and model are supported. Do not use an invented retry cap, universal refund percentage or generic multiplier.
- Available rarity/rank/Awakening choices must come from data. Never hardcode Awakening 30 as a cap.
- Keep recipe data, material/monster catalogs and calculation code separate so data updates do not require UI rewrites.
- Clearly label verified data, owner-confirmed values, player observations and estimates.

The confirmed Season 2 item material values are not an open question. Further work beyond A30 is a pattern/research task: test candidate recurrence rules against independent observed values before promoting any extrapolation to verified data.

## 5. Build Planner boundary

Build Planner is a separate, existing tool. Its current Skills, Star Map, Pets and Trinkets functionality, datasets, local persistence and compact share/import compatibility are not part of the Pathfinder restoration. Do not edit its code, data or tests unless the owner gives a separate instruction.

No account system is required. Do not add private account backups or user identifiers to the public repository.

## 6. Evidence and source discipline

For any IdleArc value:
1. Read the private Hub as described above.
2. Identify the exact source, game version/capture date and coverage.
3. Check the relevant current official data when freshness matters.
4. Preserve raw observations separately from normalized data and derived formulas.
5. Test a proposed formula against values not used to derive it.

Use explicit labels:
- Verified game data
- Owner-confirmed
- Player-tested / observed
- Derived calculation
- Estimate / hypothesis
- Raw source / pending review

A precise-looking output is not proof that its formula is verified. Do not silently fill missing rows or monster mappings.

## 7. Working directly on main

The owner has explicitly directed that this restoration be done directly on `main`, because Arcana Lite is not currently in active public use. Do not create feature branches, staging branches or PRs for this work. Keep commits focused and inspect the current files before editing.

Run:

```bash
npm test
npm run check
```

Also test the actual affected browser flow at phone width. Keep changes focused on the approved task. Do not modify Build Planner while restoring Pathfinder/Upgrade Calculator.

A push to `main` may trigger the configured GitHub Pages workflow. Do not claim a deployment succeeded unless the matching deployment is checked.

## 8. Project boundaries

- `fytchx/Arcana-lite` is the static companion site.
- `fytchx/Arcana` is the separate Arcana Next website; never deploy or modify it as part of Lite work.
- Fandom is a separate wiki; never publish wiki changes as part of Lite work.
- `fytchx/IdleArc-Hub` is the private knowledge base, not the public site.
- Do not add runtime dependencies on private capture tools. Use reviewed, sanitized static exports only.
