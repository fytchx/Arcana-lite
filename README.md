# Arcana (Lite)

A static companion site for IdleArc. No server, no database, no build step. Hosted free on GitHub Pages.

Home shows three expandable categories (**Tools**, **Info**, **Guides**) built automatically from one file, `registry.js`. Every page shares the same header, colors, fonts and components, and every page can still change anything about itself.

```
index.html              Home (built from registry.js)
registry.js             ★ The list of every page. Edit this to add, remove, hide or tease pages.
core/
  tokens.css            ★ The Arcana look: colors, fonts, corner radius, spacing. Change once, every page follows.
  base.css              Shared components (cards, folds, tiles, inputs, chips, tables, notes, prose)
  arcana.css            The one stylesheet every page links (fonts + tokens + base)
  shell.js              Draws header, page title, footer; reads the page's registry entry
  ui.js                 Helpers: h(), icon(), numberField, selectField, chips, fold, table, stat, note, short(), store(), data()
  markdown.js           Renders guide/info pages from Markdown (understands Arcana's [[links]] and "Table:" captions)
  home.js               Home page logic (you shouldn't need to touch it)
tools/_template/        Copy-me starting point for a tool (index.html + tool.js + tool.css)
tools/ml-xp/            Monster Level XP planner (working example)
info/_template/         Copy-me starting point for an info page (index.html + content.md + page.css)
info/data-sources/      Data & accuracy page
guides/_template/       Copy-me starting point for a guide
guides/starting-a-new-season/   Your Season 3 starter guide
assets/                 Logo, app icons, ~150 Arcana line icons (assets/icons/…)
data/                   (create when needed) static JSON your tools load with data('file.json')
scripts/new-page.mjs    Make a new page from a template and register it
scripts/check.mjs       Checks the registry before deploy (runs automatically on GitHub)
```

## Add a page

```sh
node scripts/new-page.mjs tool  upgrade-costs "Upgrade Costs" "Gold and materials for every slot"
node scripts/new-page.mjs info  rune-words    "Rune Words"    "All 24 rune words and their bonuses"
node scripts/new-page.mjs guide retaliation-warrior "Retaliation Warrior" "From first build to endgame"
```

That copies the template into a new folder and adds it to `registry.js`. If the id is already there as `status: 'soon'` (like `upgrade-costs` and `pathfinder`), it flips it to live. Then:

- **Tool:** write your UI in `tools/<id>/tool.js`. The template shows every building block.
- **Info / Guide:** write Markdown in `content.md`. Archived guides from the Arcana Archive paste straight in.

No terminal? Copy a `_template` folder in GitHub's web editor, rename it, change `data-page="..."` in its `index.html` to the new id, and add an entry to `registry.js` by hand.

## Remove, hide or tease a page

All in `registry.js`:

| Want | Do |
|---|---|
| Remove | Delete the entry (and the folder if you want it gone) |
| Hide from Home but keep the URL working | `status: 'hidden'` (see hidden pages with `?all` on the Home URL) |
| Show as "Soon" | `status: 'soon'` (no folder needed) |
| Move to another category | Change `category` |
| Add a category | Add to `CATEGORIES` |

## Change the look

- **Whole site:** edit `core/tokens.css` (accent color, background, fonts, corner radius, spacing).
- **One page:** put overrides in that page's `tool.css` / `page.css`, e.g. `:root { --accent: #36C2D4; --maxw: 960px; }`.
- **One page's accent, including its Home tile:** add `accent: '#36C2D4'` to its registry entry.
- **Badges** like `badges: ['Estimated']` show on the tile and the page head. Words containing "estimat", "verified", "stale" or "soon" get colored automatically.

## Run it on your computer

ES modules don't load from `file://`, so use any local server:

```sh
npx serve .            # or: python3 -m http.server 8080
```

Then open http://localhost:3000 (or :8080).

## Deploy (GitHub Pages, free)

1. Push this folder to a GitHub repo (your existing `fytchx/Arcana-lite` works: replace its contents, keep the history).
2. Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` runs `scripts/check.mjs` and publishes. The site is at `https://<user>.github.io/<repo>/`.

Paths are all relative, so it works on a sub-path like `/Arcana-lite/` and on a custom domain.

## Data and trust

Tools should say where their numbers come from. Use the `Estimated` badge for anything fitted from screenshots, and a `fold('How this is calculated', …)` at the bottom of each tool. The Arcana Archive (`01-data`, `02-formulas`) has every dataset and formula from Seasons 1–2, labeled by trust level.

`tools/ml-xp/engine.js` is byte-for-byte the engine from Arcana (`src/pathfinder-ml-xp.js`, main `540edc1`); only the UI is new.
