# Arcana — Product and Restoration Plan

**Status:** Current owner-approved direction  
**Updated:** 2026-12-23  
**Repository:** `fytchx/Arcana-lite`  
**Working branch:** `main`

This document is the authoritative product brief for the current Arcana Lite restoration. It supersedes older plans that describe one combined Pathfinder workflow, multi-slot configuration, no-tool scope, or an expanded Build Planner project.

## 1. Product scope

Arcana is a static, mobile-first IdleArc companion with three active tools:

- **Pathfinder**
- **Item Upgrade Calculator**
- **Build Planner**

It also retains its Season 3 guides and static reference pages.

Pathfinder and Item Upgrade Calculator are distinct tools with separate homepage buttons. Both open the same destination, `tools/pathfinder/`, and select their own tab. Build Planner remains a separate destination and is not part of this restoration.

### Explicitly out of scope for this restoration

- Rebuilding or redesigning Build Planner.
- ML XP calculator and standalone Pet Calculator development.
- Accounts, authentication, private profiles, cloud saves or database features.
- Owned-material inventory, shortfall tracking or personal Forge imports.
- Multi-slot Pathfinder planning.
- Route and Lookup modes.
- Any Arcana Next / Railway / Fandom changes.

Legacy files may remain until their safe retirement is separately planned. Do not let their presence redefine the active product.

## 2. Current repository facts

The repository is a static site using:
- `index.html` and `registry.js` for homepage and routing metadata.
- `core/` for shared UI, shell and design tokens.
- `tools/pathfinder/` for the shared Upgrade Tools destination.
- `tools/build-planner/` for the separate Build Planner.
- `data/` for versioned static datasets.
- `guides/` and `info/` for reader-facing content.

The current Pathfinder implementation is a legacy combined interface. It includes Planner, Route and Lookup modes, multi-slot state, owned materials, Forge JSON import, hardcoded Awakening 30 and a global refund assumption. It is not the approved final interface.

The current Build Planner contains Skills, Star Map, Pets and Trinkets functionality with local persistence and compact share/import. Preserve it as-is during this task.

## 3. Homepage and navigation

The Tools section must expose **two separate, equally clear actions**:

1. Pathfinder
2. Item Upgrade Calculator

Both navigate to the same page, with a URL/state parameter or equivalent mechanism selecting the correct tab. Keep the existing stable `tools/pathfinder/` destination so current bookmarks and internal links are not broken.

Build Planner remains its own separate homepage action.

Do not put Pathfinder and Item Upgrade Calculator into one combined card that makes them look like a single action. Do not route them to separate duplicate implementations.

## 4. Pathfinder tab

Restore the original single-item progression workflow.

Required controls:
- Rarity selector.
- Rank selector.
- Awakened checkbox.
- Awakening selector shown when Awakened is enabled.
- Horizontal rank slider.

The slider and selectors must remain synchronized. Selecting a rarity/rank/Awakening must display the correct step and its material requirements. Show biome/monster context in a compact, readable way.

Do not include:
- Multiple equipment slots or quantity controls.
- Owned-material counts or shortfall calculations.
- Route/farming checklist mode.
- Material Lookup mode.
- Forge JSON import.

Available ranks and Awakening values must be read from the recipe data. Do not hardcode an Awakening 30 ceiling.

The original Pathfinder is a progression browser for one item, not the quantity calculator.

## 5. Item Upgrade Calculator tab

The calculator is a separate, compact quantity workflow.

Required inputs:
- Shared starting rarity and rank.
- Shared target rarity and rank.
- Quantity of identical items, minimum 1 and maximum 11.

All items use the same start and target. There are no per-slot forms, item names, item art cards or equipment configuration steps.

Results:
- Compact biome-ordered material grid/list.
- Monster/material identity and required quantity.
- Lowest, Expected and Highest quantities shown together wherever all three are supported.
- Gold per step and gold totals (config formula, added 2026-12-26).

Keep the setup and results compact on phone screens. Do not show a misleading cost table before valid inputs exist. Avoid extra setup tabs, wizard steps and redundant explanatory panels.

## 6. Calculation contract

### Confirmed inputs and decisions

- The owner confirms that the existing Season 2 material upgrade values are correct. Preserve those values as the baseline.
- Gold is shown in both Pathfinder and Item Upgrade Calculator (owner request 2026-12-26). Awakening Rank-Up gold is unknown and left out.
- The owner confirms pity attempts increase with higher rarity/rank, including progression through Awakening and beyond.
- The owner confirms base success chance decreases at higher rarity.
- Pity and success data belong to individual recipes, not global hardcoded constants.
- Lowest / Expected / Highest are retained. They are not to be removed for cosmetic simplicity.

### Rules for implementation

1. Separate recipe data, material/monster catalogs, manifest metadata and calculation code.
2. Make rarity, rank and Awakening availability data-driven.
3. Preserve original verified material values without transcribing or rounding them differently.
4. Keep success chance, pity threshold, refund behavior and rounding explicit per recipe/data profile when known.
5. Do not assume a universal 30% failure refund.
6. Do not treat the old generic pity model as verified game logic.
7. Do not invent a pity cap, retry multiplier or Highest bound.
8. Expected and Highest may only be calculated when the necessary source-defined inputs and defensible model are available. Otherwise label them unavailable; never fabricate a number.
9. Test results against known recipe examples and independent source observations.
10. Preserve exact integer quantities where the game uses integer costs; document any expected-value rounding.

### Beyond A30

The existing verified/confirmed schedule currently covers the available Awakening data. Extending beyond A30 is a separate pattern-discovery task. The goal is to determine whether a recurring formula or algorithm generates later values.

- Preserve raw observations.
- Record which values are directly observed versus extrapolated.
- Fit candidate patterns using a subset of known ranks.
- Test the candidate against held-out ranks and independent observations.
- Do not publish extrapolated values as verified until they reproduce unseen observations.
- If no reliable recurrence is found, leave the range explicitly unsupported.

## 7. Data and source architecture

Use replaceable, versioned static files:
- A manifest describing dataset revision, season, capture date, source lineage, trust status and coverage.
- Shared material catalog.
- Shared monster/biome catalog.
- Separate recipe data by rarity/rank/Awakening or another clear data-driven partition.

The UI and calculation engine must not contain copied game tables or hardcoded game caps. A data update should normally require replacing reviewed data files and updating their manifest, not rewriting the interface.

For each dataset, distinguish:
- Verified game data.
- Owner-confirmed values.
- Player-tested observations.
- Derived calculations.
- Estimates/hypotheses.
- Raw source awaiting review.

Any offline research or data-collection workflow stays outside this repository. Arcana remains static. Export only reviewed, sanitized JSON. Never include credentials, account identifiers or private player data in the public repository. Never call authenticated game endpoints at runtime.

## 8. Build Planner — preserve, do not expand in this task

Build Planner is a separate existing tool. Its current functionality includes:
- Class Skills.
- Star Map.
- Pets.
- Trinkets.
- Local persistence.
- Compact share/import with compatibility for existing formats.

The current task does not authorize changes to its UI, schemas, datasets, formulas, share codec, tests or local storage. Do not remove existing sections or rewrite its implementation. Do not add accounts, private backups or cloud persistence.

Any future Build Planner changes require a separate, explicit task.

## 9. Design and mobile requirements

- Use the existing Arcana Lite dark/purple design system and shared tokens.
- Keep the site static and lightweight.
- Design for Android phone screens first.
- Use compact selectors and readable material rows.
- Avoid oversized cards, unnecessary vertical spacing and repeated explanatory copy.
- Keep touch targets usable and focus states visible.
- Test at 360px, 390px and 430px widths plus desktop.
- No whole-page horizontal overflow.
- Do not replace official IdleArc game art with generic substitutes or invent monster/material art mappings.

## 10. Implementation order

### Phase 0 — Current-state audit
- Read this plan, START-HERE.md and README.md.
- Inspect current `main`, registry, homepage rendering, Pathfinder, Build Planner boundaries, datasets and tests.
- Read IdleArc-Hub START-HERE.md, PROJECT-STATE.md, CATALOG.md and relevant data/intake.
- Identify reusable original Pathfinder code and recipe data.
- Produce a concise file-by-file implementation checklist.
- Do not change Build Planner.

### Phase 1 — Restore homepage/navigation and shared page shell
- Add two separate homepage actions.
- Keep one stable shared destination.
- Add deterministic tab selection from each action.
- Preserve existing Pathfinder route/bookmarks.
- Keep Build Planner a separate action.

### Phase 2 — Data and calculation foundation
- Extract the confirmed Season 2 material schedule without changing values.
- Preserve per-recipe pity/success data where supported.
- Build versioned data files and shared catalogs.
- Remove unsupported global assumptions.
- Add schema, coverage, continuity and calculation tests.
- Keep beyond-A30 pattern research separate from confirmed values.

### Phase 3 — Pathfinder restoration
- Rebuild the single-item selector/slider experience.
- Make rarity, rank and Awakening options data-driven.
- Display material requirements by biome/monster.
- Remove Route, Lookup, owned-material, shortfall, Forge JSON and multi-slot interfaces.
- Do not add quantity controls to Pathfinder.

### Phase 4 — Item Upgrade Calculator
- Add shared start/target selectors and quantity 1–11.
- Reuse the same recipe data and calculation engine as Pathfinder.
- Show biome/monster materials and supported Lowest/Expected/Highest quantities.
- Keep the result view compact and phone-friendly.

### Phase 5 — Verification
- Run `npm test` and `npm run check`.
- Test the complete browser flow at phone widths.
- Verify old internal links still open the shared page.
- Verify each homepage action opens the correct tab.
- Test known costs and all displayed scenario outputs.
- Confirm Build Planner is unchanged.
- Check the matching GitHub Pages workflow if a push triggers deployment; do not assume it succeeded.

## 11. Acceptance criteria

- Homepage has separate Pathfinder and Item Upgrade Calculator buttons.
- Both buttons open the same page and select the intended tab.
- Build Planner remains a separate, unchanged tool.
- Pathfinder is a single-item progression browser with rarity, rank, Awakened, Awakening and horizontal slider controls.
- Item Upgrade Calculator has one shared start, one shared target and quantity 1–11.
- No owned-material tracking, shortfall tracking, Route, Lookup or Forge JSON import appears in either restored upgrade tool.
- No hardcoded Awakening 30 cap or universal refund assumption remains.
- Lowest / Expected / Highest are preserved where mathematically supported and clearly unavailable otherwise.
- Confirmed Season 2 material values remain unchanged.
- Beyond-A30 extrapolations are not mislabeled as verified.
- All new game values are data-driven and provenance-labeled.
- Tests pass and affected screens work on Android phone widths.
- No Build Planner regression or unrelated Arcana Next/Fandom change.

## 12. Owner decisions

| Date | Decision | Status |
|---|---|---|
| 2026-12-22 | Upgrade Calculator uses one shared start/target and quantity 1–11. | Owner-confirmed |
| 2026-12-22 | Pathfinder and Upgrade Calculator share one destination with separate tabs. | Owner-confirmed |
| 2026-12-22 | Lowest, Expected and Highest remain visible together where supported. | Owner-confirmed |
| 2026-12-23 | Existing Season 2 material values are correct. | Owner-confirmed |
| 2026-12-23 | Remove gold costs from both upgrade tools. | Owner-confirmed |
| 2026-12-26 | Add gold costs back, from the game config formula. | Owner request |
| 2026-12-23 | Preserve rarity/rank-specific pity and success data; do not use universal assumptions. | Owner-confirmed |
| 2026-12-23 | Restore original single-item Pathfinder controls; available Awakening values come from data. | Owner-confirmed |
| 2026-12-23 | Remove Route, Lookup, owned materials, shortfall, Forge JSON and multi-slot Pathfinder features. | Owner-confirmed |
| 2026-12-23 | Build Planner remains separate and untouched during upgrade-tool restoration. | Owner-confirmed |
| 2026-12-23 | Work directly on `main`; no feature branch/PR workflow for this restoration. | Owner-confirmed |

---

**Current status:** Direction and restoration requirements are locked. The next task is the file-by-file implementation audit on `main`, followed by the shared navigation/data foundation. No Build Planner changes are included.
