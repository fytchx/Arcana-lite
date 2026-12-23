# START HERE — Arcana Lite (AI Orientation)

**Repository:** `fytchx/Arcana-lite` (public, GitHub Pages from `main`)  
**Last updated:** 2026-12-23  
**Purpose:** Give any AI session with zero prior context a fast, accurate map of this repo, its rules, its verified Season 3 game data, and the Android Termux delivery workflow.

## 1. What this repo is (and isn't)

- **Arcana Lite** is a lightweight, **community-facing**, static companion site for IdleArc.
- **Zero backend, zero build step, mobile-first.** Everything currently available should fit comfortably on a phone screen. Do not add frameworks, databases, or servers unless the owner explicitly approves.
- **Keep public docs clean.** Never include personal account IDs, character/guild member identifiers, or details about private/personal extraction tools in public-facing pages, data files, or guides.

## 2. Read these files next

1. `README.md` — site layout and local run commands.
2. `registry.js` — single source of truth for every page, category (`tools`, `guides`, `info`), badge, icon, and status (`live`, `soon`, `hidden`).
3. `docs/AI-HANDOFF-SEASON-3.md` — Season 3 architecture and safe editing rules.
4. `docs/SEASON-3-REFERENCE.md` — existing Season 3 systems snapshot (packs, Star Map, class skills, balance changes).
5. `docs/SEASON-3-API-AND-MECHANICS-2026-12-23.md` — verified mechanics, formulas, Forge snapshot, crafting rules, Winter Festival 2026, Guild Boss config, and quirks from the December 23, 2026 Season 3 capture.
6. `data/README.md` — dataset trust labels (`config`, `verified`, `estimated`, `model`) and Seasonal vs Permanent separation rules.

## 3. Repository map

- `index.html` — home page generated from `registry.js`.
- `core/` — shared shell (`shell.js`, `home.js`, `markdown.js`, `ui.js`) and styles (`tokens.css`, `base.css`, `arcana.css`).
- `tools/` — browser-only calculators (`ml-xp`, `build-planner`, `pet-planner`, `pathfinder`).
  - **Do not overwrite** `tools/ml-xp/` — it must keep its `Estimated` badge.
- `guides/` — Markdown guides (`pets`, `season-3`, hidden `starting-a-new-season`).
- `info/` — reference pages (`data-sources`, `season-3-reference`), shown via the header Info button (`headerOnly: true`).
- `data/` — static JSON datasets (`class-skills-s3.json`, `star-map-v18.json`, `forge-and-crafting-s3-2026-12-23.json`).
- `archive/` — superseded/retired pages, tools, or datasets (`archive/<category>/<id>-<label>/`). Never delete old data outright without archiving.
- `scripts/check.mjs` — validation gate run via `npm run check`.

## 4. Verified Season 3 mechanics highlights (2026-12-23)

Full tables and endpoint notes live in `docs/SEASON-3-API-AND-MECHANICS-2026-12-23.md` and `data/forge-and-crafting-s3-2026-12-23.json`.

- **Attack damage pipeline:** `(weapon + jewelryFlat + starFlat)` → multiply by `(1 + additivePctSum / 100)` → multiply by `multiplicativeProduct` → add `postBaseFlat` (`runeFlat`, `guildFlat`).
- **Affix locks are single-use on full rerolls:** Locking an affix protects it through one `reroll-all-affixes`, then resets `is_locked` to `false`. Single-slot `change-affix` swaps do not consume locks.
- **Drop-bonus retype preserves magnitude:** Retyping a drop bonus (e.g. `fierce` → `thorned`) keeps the numeric value identical (`8.45` → `8.45`).
- **Reforging:** Consumes 3 items per reforge. Newly reforged items can be fed directly into the next reforge.
- **Forge tiers:** Standard Tier 4 (Epic) tracks cap at Lv 19 (`3,125` gold tier-up); Tier 5 (Legendary) tracks (e.g. `chest_armor`) cap at Lv 24 (`6,563` gold tier-up).
- **Gems:** Observed single fuse cost `500` gold; bulk fuse scales linearly (`1,000` gold for 2); observed socket unlock cost `27,627` gold per socket.
- **Guild Boss:** `30s` fight duration, `15` arcstone retry, pool arcstone rewards `{1: 250, 2: 200, 3: 150, participant: 100}`.
- **Winter Festival 2026:** Christmas shelf `2026-12-23` → `2027-01-06` UTC; New Year shelf `2026-12-30` → `2027-01-06` UTC.
- **API quirks:** HTTP `200` mutation responses place `success.*` confirmation strings in the `error_code` field. `GET /api/forge/awaken/costs` returns `405` (expects another verb, likely `POST`).

## 5. Rules when editing

- Always match every `registry.js` entry's `id` to its `index.html` `data-page="<id>"` attribute, ensure `path` exists (unless `status: 'soon'`), and verify icons exist under `assets/icons/`.
- Always label datasets using `_meta.trust` (`config`, `verified`, `estimated`, or `model`) and include capture date (`YYYY-MM-DD`) and realm (`seasonal` vs `permanent`).
- Deliver small, safe updates as a `.zip` unpacked directly inside `~/Arcana-lite` on Android Termux.
- Run `npm run check` before committing/pushing.

## 6. Android Termux push command

```bash
cd ~/Arcana-lite && unzip -o ~/storage/downloads/<package>.zip && npm run check && git add -A && git commit -m "<message>" && git push
```
