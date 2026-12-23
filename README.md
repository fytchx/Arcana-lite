# Arcana (Lite)

A static companion site for IdleArc. No server, no database, no build step. Hosted free on GitHub Pages.

Home shows three expandable categories (**Tools**, **Info**, **Guides**) built automatically from one file, registry.js. Every page shares the same header, colors, fonts and components, and every page can still change anything about itself.

## Start here

- [Current Build Plan](docs/BUILD-PLAN.md) — owner-approved product direction and implementation brief for the Upgrade Tools page and expanded Build Planner. Planning only; inspect current source and follow its data gates before coding.
- [AI handoff: Arcana Lite + Season 3](docs/AI-HANDOFF-SEASON-3.md) — architecture, game context, editing guidance and safe integration instructions.
- [Season 3 reference](docs/SEASON-3-REFERENCE.md) — mechanics, class skills, balance changes, provenance and what still needs testing.
- [Starting Season 3 guide](guides/starting-a-new-season/content.md) — editable Markdown guide in the Guides category.
- [Development notes](docs/BRANCH-AND-RELEASE-PROCESS.md) — branch roles, tests and owner-controlled releases.

## Site structure

- index.html — Home, built from registry.js.
- registry.js — list of every page and category.
- core/ — shared shell, styles, tokens and UI components.
- tools/ — browser-only calculators and planners.
- info/ — static reference pages.
- guides/ — static Markdown guides.
- assets/ — Arcana logo, app icons and line icons.
- data/ — static JSON used by tools when needed.
  
## Add a page

Run the page generator where available, for example:

    node scripts/new-page.mjs guide retaliation-warrior "Retaliation Warrior" "From first build to endgame"

For a Guide or Info page, edit its content.md. The current site does not have an in-browser editor; Markdown files are edited in GitHub or a local checkout.

## Change the look

- Whole site: core/tokens.css and core/base.css.
- One page: that page's page.css or tool.css.
- Home category, page title, blurb, icon, badges and updated date: registry.js.

## Run locally

    npm run dev

Or use python3 -m http.server 8080 from the repository root and open the forwarded/local port.

## Checks and release

Run npm run check before committing. Check package.json for the available scripts. GitHub Pages deploys from successful pushes to main only. The test branch must be reconciled with the newer registry-based main architecture before it is used for staging. Keep public releases under the owner's control.

## Data and trust

Tools and guides must distinguish official verified data, estimates, player testing and strategic recommendations. See info/data-sources/ and the Season 3 reference. The ML XP tool is empirical and must keep its Estimated label.
