# Arcana Lite — Build Plan

**Status:** Planning only. No implementation is authorized by this document.  
**Owner:** Zane  
**Prepared:** 2026-12-22  
**Target:** `fytchx/Arcana-lite`  
**Design requirement:** Every new or revised screen uses Arcana Lite's existing design system.

This is the working product and implementation plan for the next Arcana Lite tool expansion. An AI or contributor with no prior chat context should be able to use this document as the task brief. Read the repository handoff and source files named below before changing code. Update this plan when the owner confirms a material design change.

---

## 0. Instructions for future AI contributors

1. Read this document first for the scope and owner decisions.
2. Read `README.md` and `docs/AI-HANDOFF-SEASON-3.md` for repository architecture, hosting boundaries, and source discipline.
3. Read the current source files listed in §2. Do not rely on this document as a substitute for inspecting the latest code.
4. For IdleArc mechanics or values, retrieve the private `fytchx/IdleArc-Hub` first: `START-HERE.md`, `context/PROJECT-STATE.md`, `CATALOG.md`, then the relevant verified data and raw intake. Check current official S3 sources when freshness matters.
5. Keep **verified game data**, **derived calculations**, **estimates**, **manual/player observations**, and **owner design decisions** explicitly distinct.
6. Do not invent missing game values, monster mappings, mutation names, item metadata, pity rules, or worst-case bounds. If evidence is missing, record the gap and stop that data-dependent implementation step.
7. Preserve existing functionality and share-code compatibility unless this plan explicitly replaces the user experience. Migrate existing data; do not silently discard it.
8. Use the existing JavaScript modules, shared shell, UI helpers, CSS tokens, page registry, static JSON and local browser persistence. No new framework, backend, database, accounts, Railway service, or paid runtime dependency without explicit owner approval.
9. Work on an isolated feature branch based on the current registry-based `main`. The existing `test` branch is known to contain an older incompatible architecture; inspect and reconcile it before using it. Do not develop directly on `main`.
10. Run the repository checks and real phone-width browser checks. A passing check is not permission to merge or publish.
11. Never merge a PR, push a release to `main`, publish Fandom edits, or deploy Arcana Next without the owner's explicit instruction.
12. When implementation changes the behavior or file layout, update this plan and the AI handoff so the next contributor is not working from stale instructions.

## 1. Product goals and non-goals

### Goals

- Make the Upgrade Calculator and Pathfinder complementary tools with a clear distinction.
- Expand the Build Planner into a fast, optional-depth build documentation and sharing tool.
- Keep the full Build Planner usable in **under 10 minutes** for a typical player, while allowing a useful partial build to be created in much less time.
- Make every workflow understandable on a phone without requiring landscape orientation.
- Preserve Arcana Lite's current visual identity and lightweight static hosting.
- Reuse existing data, artwork, shell components and working calculation logic where appropriate, after auditing their provenance and compatibility.

### Non-goals

- Do not turn the Build Planner into a full character-management simulator or require every field to be completed.
- Do not require login, accounts, cloud saves, a server, a database or a backend.
- Do not replace the existing Arcana theme with a new visual language.
- Do not make the Upgrade Calculator depend on users entering individual item names, item art, affixes or equipment notes.
- Do not silently claim that an estimate or incomplete source is verified.
- Do not rewrite Star Board mechanics merely to polish its presentation.

## 2. Current repository baseline (inspected 2026-12-22)

The current default branch is `main`, at commit `73a33c8bf26ddcadc034e9a2da53beffeb089a2c` when this plan was prepared. Re-check HEAD before implementation.

### Architecture and design

- `index.html` — static home entry point.
- `registry.js` — authoritative page/category registry used by the homepage.
- `core/tokens.css` — global color, typography, shape and spacing tokens.
- `core/base.css` and `core/arcana.css` — shared components and global styles.
- `core/shell.js` — shared page shell.
- `core/ui.js` — shared DOM/UI helpers.
- `tools/` — independent browser-side tools.
- `data/` — static game/planner datasets.
- `assets/icons/` — Arcana's reusable SVG icon library.
- `scripts/check.mjs` and `package.json` — repository checks and available commands.

Use the existing Arcana tokens. Current key values include page background `#0C0A14`, purple accent `#B026FF`, card surfaces `#17131F` / `#1F1A2B`, line `#2C2540`, Exo 2 headings and Rajdhani body text. Read `core/tokens.css` at implementation time rather than copying token values into new global styles. Use existing `a-*` shared classes and page-scoped prefixes for new components.

### Existing tools and data

- `tools/build-planner/tool.js` — current Build Planner implementation (about 41 KB at inspection). It currently has **Skills**, **Star Map**, and **Share** tabs. Skill allocation and Star Map drawing/calculation already exist.
- `tools/build-planner/tool.css` — current planner styles.
- `data/class-skills-s3.json` — Season 3 class skill data loaded by the planner.
- `data/star-map-v18.json` — Star Map v18 data loaded by the planner.
- `tools/pathfinder/tool.js` — current combined Pathfinder + Upgrade Costs tool (about 39 KB).
- `tools/pathfinder/tool.css` — current Pathfinder styles.
- `tools/pathfinder/data.js` — current recipe/material dataset (about 262 KB).
- `registry.js` — currently lists one Pathfinder tool and the Build Planner; there is not yet a separate Upgrade Calculator entry.

### Existing Build Planner sharing

Sharing already exists and must be preserved and expanded:

- Arcana links use a `#b=` fragment containing Base64URL-encoded JSON.
- The current JSON bundle uses `v: 1`, with optional `cs` and `sm` fields.
- `cs` contains the compact IdleArc-compatible Class Skills `c2` representation.
- `sm` contains the compact IdleArc-compatible Star Map `m2` representation.
- The planner can export an Arcana link, a JSON bundle, or raw IdleArc c2/m2 codes.
- Import accepts Arcana links, JSON, and c2/m2 codes. Import is selective: a bundle may contain Skills, Star Map, or both.
- Current export validation requires at least one selected planner to contain data. The expanded planner must relax this: **any non-empty subset of the four sections is a valid build**, and empty sections are not required.
- Current sharing serializes JSON and then Base64URL-encodes it. This is readable and simple but makes links longer than necessary. The user specifically wants a shorter import/share code.

Do not remove the old c2/m2 decoders or invalidate existing `#b=` links. Design and test a compact next-generation format alongside the legacy reader. A new format must be versioned, deterministic, lossless, and backward compatible. Compare representative short, typical and fully configured builds before choosing the codec. Prefer a small schema-specific compact encoding (short field keys, dictionary/index values, omitted defaults and compact numeric representations) over adding a heavy dependency. Native browser compression may be evaluated, but test Android browser support and provide a safe fallback. Do not trade away reliable import for a shorter string.

### Existing Upgrade Calculator / Pathfinder state

The current `tools/pathfinder/` page is a unified tool with:
- 11 equipment slot rows and per-slot current/target tier, level and awakening settings.
- Single-slot / all-slot scope.
- Expected mode with pity and a 30% failed-attempt material refund, plus a base-cost mode.
- Material shortfall tracking and owned-material values.
- Import of AetherLens / Forge Options JSON.
- Planner, Route and Lookup views.

The current recipe data identifies a 2026-12-22 verification date and says live Season 3 Forge Options T3/T4 matched the cached recipe graph. That statement does **not** establish that every recipe, tier, awakening rank, pity behavior, or displayed maximum has been independently verified.

The new product direction is intentionally simpler. Audit which existing engine/data pieces can be reused, which current UI features should be retired from the main flow, and what evidence is required before displaying costs. Do not simply relabel the current page and assume the desired interface is complete.

### Existing branch and release status

- `main` is the current registry-based stable/public GitHub Pages baseline.
- `test` is not currently a safe staging base; it contains an older single-page architecture and must be reconciled first.
- Open PR #1 concerns development notes/staging workflow.
- Open draft PR #2 contains original RPG SVGs and notes about the separate IdleArc 1.4.5 artwork bundle. It is unmerged. Do not assume its assets are on `main`.
- GitHub Pages deploys from successful pushes to `main`. No deployment is part of this plan.

## 3. Shared Upgrade Tools page

### Product structure

The homepage should feature **one compact Upgrade Tools box/card** that clearly presents both tools:

- **Upgrade Calculator** — plan the material cost of upgrading one item configuration across multiple equipment pieces.
- **Pathfinder** — inspect one upgrade path and the monster materials required at each rank.

Both tools live on the **same destination page**, with two distinct top-level tabs: **Upgrade Calculator** and **Pathfinder**. They complement each other but must not be merged into one complicated workflow.

Preserve existing internal links and bookmarks. The current public registry entry is `id: pathfinder`, path `tools/pathfinder/`. Prefer keeping that stable path/ID as the shared Upgrade Tools destination unless an audit finds a clear routing reason to add an alias. Update its display title/blurb and homepage presentation without breaking existing links.

### 3.1 Upgrade Calculator — compact setup

The setup must contain only:

1. Starting rarity and rank.
2. Target rarity and rank.
3. Number of items/equipment slots to apply the same upgrade to, from **1 through 11**.

All selected items share the same start and goal. This is a quantity calculation, not 11 independent item forms. Example: a player has four pieces at T5 and wants all four to reach T6; they select T5, T6 and quantity 4.

Do not add:
- Item art or item cards.
- Item-name selection.
- Individual per-slot start/goal fields.
- A slot dropdown or item switching.
- Unnecessary setup tabs, modal flows or separate result pages.

The initial state should be clean and compact. Do not show a confusing cost table before valid inputs exist. Once configured, show the table immediately below the setup.

### 3.2 Upgrade Calculator — biome/monster material grid

The grid is the main product. Optimize for near-instant comprehension on a phone.

- One thin horizontal row per biome, ordered from lowest to highest.
- Each row includes subdued/faded biome artwork and the zone name.
- Each biome row has **five monster cells**.
- Each monster cell displays its material icon and all three quantities together: **Lowest / Expected / Highest**.
- Expected is visually central or otherwise easiest to identify, but do not hide the other two values behind a toggle.
- Tapping a monster cell opens a small detail surface with the monster artwork and monster name. It should not navigate away from the table.
- Keep the table compact and aligned. Avoid large cards, tall biome panels, repeated explanatory copy and excessive decoration.
- The user should be able to scan a biome and understand which monsters/materials matter without opening every detail.
- The setup contains no equipment art; monster/material imagery belongs only in the results grid and detail surface.

Mobile layout is a hard requirement. Prototype the five monster cells at 360px, 390px and 430px viewport widths. Prefer a compact fixed biome label/art rail plus five equal monster cells. If any horizontal overflow is necessary, constrain it to the table region and make the interaction obvious; do not cause whole-page horizontal scrolling. Keep numbers legible and use tabular numerals. Do not solve density by making text unreadably small.

### 3.3 Cost definitions and calculation contract

The three displayed values must have precise, documented meanings:

- **Lowest:** the minimum material requirement under the defined best-case path.
- **Expected:** expected material requirement with the verified pity behavior and applicable failed-attempt refunds.
- **Highest:** the maximum material requirement under a defensible, documented bound.

The expected model must be derived from verified game rules and tested against known examples. Existing code currently models expected attempts with a pity progression and a 30% failed-attempt material refund; verify that rule against current S3 sources before reusing it.

**Highest is an implementation gate.** Do not invent a retry cap, treat unlimited failures as a finite number, or silently multiply expected cost. First establish the game's guarantee/pity ceiling and refund rules from current sources. If the data cannot support a valid finite maximum, document the limitation and ask the owner how it should be presented; do not label an estimate as a true maximum.

The engine should calculate material totals by source monster/biome and then aggregate any shared materials correctly. Keep fragments/essences and monster drops distinct where the UI needs to show them. The grid should only display real, source-backed monster/material mappings. If a biome does not have five valid monster cells in the source, resolve the data mismatch rather than inventing a monster.

The previous Hub direction (2026-12-04) described 11 independently configured equipment rows with individual levels and quantities. **This newer owner decision supersedes that UI direction for this calculator:** one shared starting rarity/rank, one shared target rarity/rank, and one quantity from 1–11. The shared recipe schedule and the need to verify the October 17 workbook remain relevant. Do not reintroduce the old 11-row form.

### 3.4 Pathfinder tab — original per-item experience

Restore/preserve the original Pathfinder interaction as a focused individual-item explorer:

1. Choose the upgrade family/path:
   - Common through Infernal progression.
   - Awakened gear progression.
2. Select the item's rarity where applicable.
3. Show a horizontal rank slider.
4. Drag from the starting rank to the target rank.
5. Show the materials required for that exact progression, organized by biome and monster.
6. Tapping a monster/material reveals its artwork and name.

Pathfinder answers: **“What does this one item's path require, and which monsters provide those materials?”** The Upgrade Calculator answers: **“What will upgrading this many identical items cost in total?”**

Keep the two tabs visually consistent and share underlying verified recipe/material data and pure calculation helpers where appropriate. Do not force the user to configure 11 gear rows, owned materials or an AetherLens import just to use the original Pathfinder slider. Audit existing Route/Lookup/shortfall/import features and retain only what can live unobtrusively without compromising the simple two-tab experience. Do not delete useful functionality without recording the decision.

### 3.5 Homepage presentation

Show one cohesive Upgrade Tools feature box on the homepage, with two clearly distinguishable entries/actions for Upgrade Calculator and Pathfinder. The user should understand that these are complementary tools on one destination page. Use existing Arcana feature-card styling and current icon assets. Do not create two unrelated large homepage cards.

## 4. Build Planner expansion

### Core product requirement

The Build Planner is a **build documentation, import and export tool**, not a full character simulator.

A player should be able to:
- create a useful partial build in roughly 1–2 minutes;
- fill in a complete typical build in **under 10 minutes**;
- leave any field or entire section empty;
- return to edit or share the build without being forced through a setup wizard.

The interface should feel quick and optional. Do not add mandatory fields, required completion percentages, or warnings just because a section is empty. Empty slots are valid.

### 4.1 Four primary tabs

The Build Planner has exactly four primary content tabs:

1. **Skills**
2. **Equipment**
3. **Pets**
4. **Star Board**

The existing Share tab should not become a fifth primary content tab. Keep import/export accessible through a compact global action (for example, a Share/Import button opening a focused dialog or panel). Do not bury sharing, which already exists and is an important current capability.

Rename the visible **Star Map** tab to **Star Board** if that is the owner's intended player-facing term, but preserve the existing Star Map v18 data and calculation model unless the owner approves a mechanics change. Document the difference between the player-facing label and internal data naming.

### 4.2 Skills tab

- Preserve current class selection, specialization/tree tabs, skill ranks, prerequisite/tier gates, bonus-rank handling, undo/reset behavior, and skill descriptions.
- Keep the current compact mobile layout.
- Re-audit current skill data against the latest official Season 3 class-skills planner revision before claiming it is current.
- Do not rewrite the skill engine as part of the Equipment/Pets work unless a concrete compatibility issue requires it.

### 4.3 Equipment tab

Present a compact mock equipment loadout recognizable from the in-game layout.

- Use the 11 equipment positions represented by the current Pathfinder slot list where those match the current game: Main Hand, Off-Hand/Shield, Torch, Helmet, Chest, Boots, Gloves, Belt, Amulet, Ring 1 and Ring 2.
- Verify the exact current in-game slot layout and naming before finalizing visual placement.
- Show empty slots clearly. Clicking a slot opens the same style of item-selection surface used elsewhere in the planner.
- The player chooses an item for that slot; selecting an item fills the mock loadout.
- Use correct item identity/art only when the matching item dataset and asset are verified. Existing Arcana equipment SVGs are generic slot icons, not a substitute for the correct item image.
- Do not require rarity, rank, every affix or every stat roll merely to place an item. Additional detail should be optional and only added if it helps reproduce the build.
- Make it visually clear which slots are empty and which contain a selected item.

Include one straightforward optional **Build Description / Notes** area. Its purpose is to explain the build to another player and support importing/recreating it. Prompt with examples such as:
- stat priorities and desired rolls;
- gems;
- drop bonuses;
- important item/affix considerations;
- other notes needed to reproduce the setup.

Prefer a single comfortable text area with a concise hint over a complex form builder. Keep it optional, quick to fill, and included in exports. Do not force the user to enter information already represented by selected items.

### 4.4 Pets tab

- Show four pet slots in a clean **2×2 grid**.
- All four begin empty.
- Clicking an empty or filled slot opens a compact pet selector/configuration surface.
- Each pet configuration includes:
  - pet selection;
  - nature selection;
  - six mutation selections.
- The user may configure zero, one, two, three or four pets. Partial pet configuration is valid.
- Verify the current S3 pet catalog, nature values and mutation schema from current official/Hub sources before building selectors. Do not invent mutation names or assume an older season's fields are unchanged.
- Show the selected pet and its configuration clearly without making the 2×2 overview too dense.
- Use a consistent selection and edit interaction with Equipment.

### 4.5 Star Board tab

The current planner has a functioning Star Map v18 interface and calculations, including chapter selection, Solo/Pack mode, face selection, star cells, beacons, powers and total stat output.

Polish the existing experience:
- improve hierarchy, labels, spacing, touch targets and selected/active states;
- make the board and its inspector easier to understand on a phone;
- improve chapter navigation and totals readability;
- preserve the existing board geometry, data mapping and calculation behavior unless verified data or an owner-approved design change requires otherwise;
- avoid an unrequested mechanics redesign.

First inspect the current UI at phone width and record specific usability defects. Do not call a cosmetic rewrite a verified mechanics improvement.

## 5. Shared build data and import/export

### 5.1 One canonical build object

All four planner sections belong to one build document. Use a versioned, explicit schema. The exact property names may be chosen during implementation, but it must represent:

- schema/version metadata;
- class and skill configuration;
- equipment slot selections;
- optional build description/notes;
- four pet slots, each with pet, nature and six mutation selections;
- Star Board configuration;
- optional creation/update metadata only if useful and privacy-safe.

The data model must allow missing/empty sections. Do not require a complete build.

### 5.2 Import semantics

- Importing a partial build updates only the sections present in the imported payload.
- Sections omitted from an imported payload should remain unchanged in the current editor state.
- A section explicitly included as empty should clear that section.
- Validate the schema, IDs and values before applying data.
- Reject or safely ignore unknown/incompatible values with a clear message; never crash or silently map an unknown item/pet/mutation to a different one.
- Keep a clear distinction between “section omitted” and “section present but empty.”

### 5.3 Export and shorter codes

- Keep Arcana share links, JSON export and supported IdleArc c2/m2 import/export.
- Export any non-empty subset of Skills, Equipment, Pets, Notes and Star Board.
- Do not require all four planner tabs to contain data.
- Preserve legacy `#b=` v1 links and raw c2/m2 codes indefinitely unless a migration plan is approved.
- Add a compact, versioned format for new Arcana share links after measuring actual payload sizes.
- Prefer short keys, dictionary indexes for known IDs, omitted default/empty values, and compact integer encodings.
- Keep JSON as a readable interchange/debug format even if the share link uses a smaller encoding.
- Do not put private account data or personal identifiers into build exports. A build is a shareable public configuration by design.
- Test round-trip equality: export → import → export must preserve all supported values and partial-section semantics.

The current `#b=` URL encodes JSON as Base64URL, which adds overhead. The existing c2/m2 strings are already compact. The first optimization target is the Arcana bundle wrapper and the new equipment/pet fields, not an unnecessary rewrite of the c2/m2 algorithms. A compact schema-specific v2 is the preferred direction; choose the final encoding only after comparing real full-build examples and browser compatibility.

## 6. Design and interaction standards

- Use Arcana Lite's current purple/dark design system and shared tokens. No new brand, theme or unrelated visual style.
- Reuse `core/ui.js`, shared shell patterns, existing buttons, fields, cards, modals/popovers and icon helpers where appropriate.
- Use page-specific class prefixes to prevent style collisions.
- Keep touch targets comfortable and keyboard/focus states visible.
- Avoid oversized cards, unnecessary vertical gaps, decorative art that competes with information, and repeated explanations.
- Prefer compact selectors, inline status and small detail surfaces over multi-step wizards.
- Use game artwork only where it improves identification (Equipment selected item, Pets, biome backgrounds, monster detail). The Upgrade Calculator setup itself has no item art.
- Respect the distinction between official IdleArc game art and original Arcana UI icons.
- All new layouts must be tested at 360px, 390px and 430px widths and at a desktop width. No whole-page horizontal overflow.

## 7. Data verification and provenance gates

### Upgrade Calculator / Pathfinder

Before implementing numeric outputs:
1. Reopen and independently inspect the intended **October 17** upgrade recipe workbook. Do not substitute the separate August workbook.
2. Reconcile the recipe export and the four October 28 direct Forge overrides against their exact scope.
3. Recheck current Season 3 live Forge Options and the relevant game/API captures. The current repo's T3/T4 match claim is not proof for all tiers or awakening.
4. Verify rarity/rank transitions, per-step material requirements, monster/biome mappings, fragments/essences, failure chances, pity progression and refunds.
5. Establish the mathematical definitions of Lowest, Expected and Highest. Highest requires a valid finite game-backed bound.
6. Record source version/revision, capture date, source type, verification status and supersedes reference with the static dataset.

### Build Planner

Before implementing item/pet selectors:
- verify current item IDs, names, slot compatibility and two-handed rules;
- verify current official item artwork mapping;
- verify the S3 pet catalog, nature choices and six mutation fields per pet;
- verify current class skill and Star Map revisions;
- preserve data-source/version metadata with datasets.

If the latest source is unavailable, build only the UI shell with clearly marked placeholder fixtures in development; never ship placeholder values as real game data.

### Evidence labels

Use these categories consistently:
- **Verified game data** — direct current official config/API/source match.
- **Derived calculation** — deterministic result from verified inputs and documented formula.
- **Estimate** — model or projection that is not the exact server implementation.
- **Player-tested / owner-reported** — observed or supplied by players, not independently verified.
- **Raw source** — preserved source awaiting review.

Never promote an estimate or owner-reported mechanic to verified merely because the UI displays a precise number.

## 8. Implementation phases

Do not implement everything in one large change. Use small reviewable phases and preserve a working baseline.

### Phase 0 — Pre-implementation audit
- Recheck current `main`, open PRs and branch state.
- Inspect Build Planner, Pathfinder, registry/homepage, shared UI and all relevant data files.
- Review current Hub sources and official S3 revisions.
- Inspect current share-code examples and measure lengths for empty, typical and full builds.
- Capture screenshots/notes of current mobile layouts.
- Produce a short audit addendum listing reusable code, stale data, missing sources and files expected to change.
- No feature code until the audit identifies data gates and safe reuse.

### Phase 1 — Shared Upgrade Tools shell and data engine
- Define a canonical versioned upgrade dataset and pure calculation module.
- Separate calculation logic from DOM rendering.
- Add tests for tier/rank progression, quantity 1–11, aggregation, pity/refund and edge cases.
- Define the Lowest/Expected/Highest math before displaying all three.
- Create the shared two-tab Upgrade Tools page without breaking the existing route.
- Keep Pathfinder tab functional while the new calculator is developed.

### Phase 2 — Upgrade Calculator UI
- Build the compact shared start/goal/quantity setup.
- Build the five-monster-per-biome grid with faded biome artwork and three quantities per monster.
- Add the compact monster detail surface.
- Test table readability at phone widths and verify all totals against independent fixtures.

### Phase 3 — Pathfinder restoration
- Implement the Common→Infernal and Awakened paths, rarity selector and rank slider.
- Display per-monster materials in biome order.
- Reuse the same verified data/engine as the Upgrade Calculator.
- Confirm that the Pathfinder remains focused on one item and is not a second multi-item calculator.

### Phase 4 — Build Planner data model and sharing
- Define and validate the canonical four-section build schema.
- Add equipment, pet and notes fields without breaking existing Skills/Star Map imports.
- Implement partial import/export semantics.
- Design compact v2 share encoding and retain v1/c2/m2 readers.
- Add round-trip, backwards-compatibility and malformed-input tests.

### Phase 5 — Equipment tab
- Build the in-game-style 11-slot mock loadout.
- Add verified item selector and optional build notes.
- Test empty, partial and full equipment configurations.

### Phase 6 — Pets tab
- Build four empty/selectable pet slots in a 2×2 grid.
- Add pet, nature and six mutation selectors using verified S3 data.
- Test partial and full pet configurations.

### Phase 7 — Star Board polish
- Review current mobile UI.
- Implement targeted layout/readability/touch improvements.
- Preserve and regression-test Star Map v18 calculations and imports.

### Phase 8 — Homepage integration and full QA
- Present Upgrade Calculator and Pathfinder together in one Upgrade Tools feature box.
- Keep Build Planner entry clear and consistent with the existing homepage.
- Test all tools, share links, partial imports, legacy codes, local persistence and static hosting.
- Run `npm run check` and all relevant automated tests.
- Test on Android phone widths and desktop.
- Verify there are no broken internal links, missing assets, console errors or whole-page overflow.

### Phase 9 — Owner review and release
- Provide a concise implementation summary, screenshots and test results.
- Create/review PRs against the correct current base.
- Do not merge or publish until the owner explicitly approves.
- GitHub Pages release occurs only through the approved `main` workflow.

## 9. Acceptance criteria

### Upgrade Tools
- One homepage feature box leads to one shared page with two tabs.
- Upgrade Calculator has only shared start, shared goal and quantity 1–11.
- No item art/cards or per-slot configuration appears in the calculator setup.
- Results are shown as one compact biome grid, five monsters per biome.
- Each monster cell shows its material icon and Lowest/Expected/Highest values.
- Monster details open without navigating away.
- Lowest, Expected and Highest have documented, mathematically defensible definitions.
- Pathfinder has the original path/rarity/rank-slider workflow and per-monster material breakdown.
- Both tabs share verified data/calculation logic without sharing unnecessary UI complexity.
- No unverified recipe or monster mapping is presented as confirmed.

### Build Planner
- Exactly four primary tabs: Skills, Equipment, Pets, Star Board.
- Existing Skills and Star Map functionality remains intact.
- A useful partial build can be made quickly; no section is mandatory.
- A typical complete build can be filled in under 10 minutes in usability testing.
- Equipment has the in-game-style 11-slot loadout and item selector.
- Notes are optional and exported.
- Pets has four slots in a 2×2 grid; each pet supports selection, nature and six mutations.
- Star Board is easier to use on mobile without changing its verified mechanics.
- Share/import/export is accessible outside the four primary tabs.
- Legacy Arcana links and IdleArc c2/m2 codes still import.
- New compact share code round-trips all supported sections and is materially shorter than the equivalent v1 full-build link.
- Partial import changes only included sections; explicitly empty included sections clear correctly.

### Repository and quality
- Uses current Arcana design tokens and shared components.
- No backend, login, database, new framework or required paid service.
- No whole-page horizontal scrolling at tested phone widths.
- Automated checks pass; manual phone-width checks pass.
- No unapproved merge, deployment or Fandom publication.

## 10. Open questions / implementation-time decisions

Do not block the whole project on questions that can be answered by source inspection. Record findings and ask the owner only when a genuine product decision is needed.

- What exact game-side definition/bound should Highest use? Must be verified before implementation.
- Do all current biomes have exactly five material-bearing monster cells for the intended recipe ranges? Confirm from current data.
- Which existing Pathfinder Route, Lookup, owned-material and Forge JSON import features should survive outside the core slider experience?
- What exact in-game equipment layout should the mock loadout reproduce? Confirm from current client assets/screenshots.
- Are all six pet mutations independently selectable, and are duplicate mutations allowed? Verify current game rules/schema.
- Should notes support plain text only or lightweight formatting? Default to plain text unless a clear need is established.
- Which compact encoding produces the best reduction while remaining robust on Android browsers? Benchmark before choosing.

## 11. Decision log

| Date | Decision | Status |
|---|---|---|
| 2026-12-22 | Upgrade Calculator uses one shared start and goal plus a quantity from 1–11; no individual per-slot setup. | Owner-confirmed |
| 2026-12-22 | Lowest, Expected and Highest are visible together in the material grid; Expected is the visual center/default reference. | Owner-confirmed |
| 2026-12-22 | One thin biome row with faded biome art, zone name and five monster/material cells. | Owner-confirmed |
| 2026-12-22 | Pathfinder and Upgrade Calculator share one destination page as separate tabs and complement each other. | Owner-confirmed |
| 2026-12-22 | Homepage presents both upgrade tools in one feature box. | Owner-confirmed |
| 2026-12-22 | Build Planner has Skills, Equipment, Pets and Star Board; partial completion is valid and a typical full build should take under 10 minutes. | Owner-confirmed |
| 2026-12-22 | Equipment uses an in-game-style loadout; pets use four slots in a 2×2 grid with pet, nature and six mutations. | Owner-confirmed |
| 2026-12-22 | All new work follows Arcana Lite's current visual style. | Owner-confirmed |
| 2026-12-22 | Existing sharing should be retained and import/share codes investigated for substantial size reduction. | Owner-confirmed |

---

**Current status:** This document is a product/technical plan only. No tool implementation, data migration, merge, GitHub Pages deployment, Arcana Next deployment or Fandom publication is authorized by the plan itself.
