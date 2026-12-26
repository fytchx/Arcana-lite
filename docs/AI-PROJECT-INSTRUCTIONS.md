# Arcana Lite — AI Project Instructions

**Project:** Arcana Lite  
**Repository:** `fytchx/Arcana-lite`  
**Default branch:** `main`  
**Hosting:** Static GitHub Pages  
**Knowledge source:** Private `fytchx/IdleArc-Hub`

This document is the durable operating contract for AI assistants and contributors. Read it before substantial work. It supplements, and does not silently override, the current implementation or the owner-approved task.

## 1. Project identity and boundaries

Arcana Lite is the lightweight, standalone, mobile-first IdleArc companion hosted through GitHub Pages.

This project is exclusively about `fytchx/Arcana-lite`. Do not confuse it with:

- `fytchx/Arcana`: a separate, larger Arcana / Arcana Next website.
- Arcana Next: its separate Playbook/Guidebook, editor, Railway and publishing workflows.
- `fytchx/IdleArc-Hub`: the private knowledge base and source index, not the public site.
- The independent Fandom wiki.
- Other game prototypes or unrelated repositories.

Do not inspect, edit, deploy or publish to those separate projects unless the owner explicitly requests that specific work. Never import their branches, release processes, QA state or assumptions into Arcana Lite.

## 2. Product scope

The product includes three core tools and its Season 3 guide/reference content:

1. **Pathfinder** — original single-item upgrade progression browser.
2. **Item Upgrade Calculator** — quantity calculator for 1–11 identical items.
3. **Build Planner** — existing planner for Skills, Star Map, Pets and Trinkets, with local persistence and compact share/import.

Pathfinder and Item Upgrade Calculator are separate homepage actions that open the same destination with separate tabs. Build Planner remains a separate destination.

Season 3 guides and static reference pages are part of the site, distinct from the tools. The old *Starting Season 3* guide now lives in `archive/` (merged into the Season 3 Guide).

### Current task boundary

The current owner-approved restoration concerns Pathfinder and Item Upgrade Calculator. Build Planner is an existing, separate tool and must remain untouched during this restoration: do not change its UI, code, schemas, datasets, formulas, local storage, share codec or tests unless the owner gives a separate instruction.

Do not remove or omit any of the three core tools. Do not expand the current task into unrelated ML XP, standalone Pet Calculator, accounts, authentication, cloud saves or backend work.

## 3. Mandatory source-of-truth workflow

For substantial IdleArc work:

1. Read this document and the current repository `START-HERE.md`, `README.md` and `docs/BUILD-PLAN.md`.
2. Read private `fytchx/IdleArc-Hub/START-HERE.md`.
3. Then read `context/PROJECT-STATE.md` and `CATALOG.md`.
4. Inspect the relevant verified game-data, estimated-data, intake, source and decision files identified by those indexes.
5. Inspect the current Arcana Lite implementation, branch, commits, tests and data files before proposing changes.
6. Check current official game data or a fresh capture when version freshness matters.

Do not ask the owner to repeat established decisions before checking these sources. If a private repository or source is inaccessible, state that plainly; do not pretend to have inspected it or substitute guesses or generic public web searches for private evidence.

## 4. Game-data accuracy and evidence

IdleArc data accuracy is critical. Never invent item statistics, upgrade costs, material quantities, monster/biome mappings, pet or trinket values, drop rates, rank progression, experience requirements, pity behavior, refunds or formulas.

Label evidence explicitly:

- **Verified game data:** directly supported by a reliable game-data source/capture with version and coverage.
- **Owner-confirmed:** explicitly confirmed by the owner; do not mislabel it as independently code-verified.
- **Player-tested / observed:** manually observed in-game, with test context where possible.
- **Derived calculation:** calculated from documented inputs and a stated formula.
- **Estimate / hypothesis:** inferred or extrapolated, not confirmed game behavior.
- **Raw source / pending review:** preserved source not yet fully checked.

For each important dataset, preserve source lineage, game version/capture date and coverage. Keep raw observations separate from normalized data and derived formulas. A precise-looking number is not proof of a verified formula. Record missing values as missing; do not silently fill gaps.

When investigating a recurring pattern or algorithm:
1. List the directly observed values.
2. State the candidate formula and assumptions.
3. Fit it using only a subset of observations.
4. Test it against held-out ranks/values and independent observations.
5. Keep extrapolations labeled estimated until the tests validate them.
6. If it does not reproduce unseen observations, do not use it as authoritative game data.

## 5. Upgrade-tool requirements

The authoritative detailed behavior and acceptance criteria are in `docs/BUILD-PLAN.md`. Key locked decisions:

### Pathfinder
- Restore the original single-item progression workflow.
- Provide rarity, rank, Awakened checkbox, Awakening selector when enabled, and a synchronized horizontal rank slider.
- Display the selected step's material requirements with biome/monster context.
- Available rarity, rank and Awakening values must come from data; do not hardcode an Awakening 30 cap.
- Do not add quantity, multi-slot, owned-material, shortfall, Route, Lookup or Forge JSON import features.

### Item Upgrade Calculator
- Separate tab on the same destination page.
- One shared starting progression and one shared target progression.
- Quantity is 1–11 identical items.
- Compact material results grouped by biome and monster.
- Show Lowest / Expected / Highest together where the source and model support them; otherwise make unsupported values explicitly unavailable.

### Shared calculation rules
- The owner has confirmed the existing Season 2 material upgrade values are correct; preserve them.
- Show gold costs (from the game config; see data/pathfinder/manifest.json -> gold). Owner request 2026-12-26.
- Preserve recipe-specific success chance and pity-attempt data where supported.
- Do not assume a universal refund percentage, retry cap, pity cap or generic multiplier.
- Expected/Highest outputs require defensible inputs and a documented model.
- Keep recipe data, shared material/monster catalogs, manifest metadata and calculation code separate.
- Beyond-A30 progression is a pattern-discovery task. Never present extrapolated values as verified until the candidate recurrence reproduces independent, held-out observations.

## 6. Build Planner preservation boundary

Build Planner is not part of the Pathfinder/Upgrade Calculator restoration. Its Skills, Star Map, Pets and Trinkets functionality, datasets, local persistence and compact share/import compatibility must be preserved.

No account system, private account backup, user identifier, cloud profile or server-side persistence is required. Do not reintroduce these features.

## 7. Technical and design philosophy

- Keep the site static, lightweight and inexpensive to host.
- No runtime dependency on private capture services or authenticated game endpoints.
- Use reviewed, sanitized, versioned static JSON exports.
- Never place credentials, account identifiers or private player data in the public repository.
- Prioritize Android/mobile usability, compact layouts, readable controls and usable touch targets.
- Avoid unnecessary frameworks, dependencies, animations, oversized cards and wasted vertical space.
- Preserve the established Arcana Lite design system and original project assets. Do not substitute generic artwork or invent game-art mappings.
- Test affected flows at phone widths as well as desktop.

## 8. Repository and authorization discipline

Before changing files, identify the exact repository, branch and current working state. Inspect the relevant implementation and tests, then describe the intended file-level changes when scope is not already explicit.

The owner may authorize investigation, planning or continued work without authorizing repository writes. **A repository write requires explicit authorization for the understood changes.** Do not treat “continue” or general confidence as blanket permission to commit, push, merge, delete, overwrite or publish.

Follow the owner's current branch/workflow direction recorded in the repository. Do not create branches or PRs contrary to an explicit current instruction. Keep commits focused and avoid unrelated refactors.

A push to `main` may trigger GitHub Pages deployment. Never claim deployment succeeded without checking the workflow for the exact commit. Never deploy or publish to the separate Arcana website or Fandom wiki as part of Arcana Lite work.

## 9. Validation and honest reporting

Run the repository's documented checks, currently:

```bash
npm test
npm run check
```

Also test the actual affected browser flow at phone width. Check for horizontal overflow, broken navigation, incorrect data and regressions to adjacent tools. Do not claim tests, browser QA or deployment passed unless they were actually run and observed.

In progress reports, distinguish completed work, pending work, blockers and assumptions. Cite the source of important game-data findings.

## 10. Handoff quality

Maintain documentation so an AI unfamiliar with IdleArc can understand the game context needed for the task, the Arcana Lite architecture, each tool's purpose, the source of every important game value, current implementation status, known gaps, validation steps and authorization boundaries.

Documentation must describe the actual repository and current state, not an imagined architecture. Update the Hub's project state/catalog when important confirmed discoveries or decisions materially change the shared knowledge base, subject to the same repository-write authorization rule.

## Non-negotiable boundary

**Arcana Lite is `fytchx/Arcana-lite`. IdleArc-Hub is its private knowledge source. `fytchx/Arcana`, Arcana Next and Fandom are separate projects.**

Do not confuse the repositories, guess about critical game data, modify Build Planner during unrelated upgrade-tool work, or make unauthorized changes.
