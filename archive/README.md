# Archive

This folder keeps superseded or retired versions of **pages, tools, and guides** so nothing is lost when content is replaced or temporarily taken off the live site.

## Structure

- `archive/guides/<id>-<label>/` — retired or older guide versions.
- `archive/tools/<id>-<label>/` — retired or older tool versions.
- `archive/info/<id>-<label>/` — retired or older info pages.

## How to archive a page

1. Copy the live folder (e.g. `guides/<id>/`) into `archive/<category>/<id>-<version-or-date>/`.
2. Either remove its entry from `registry.js` (to take it offline completely) or set `status: 'hidden'` in `registry.js` (keeps it accessible by URL but off the Home page).
3. Run `npm run check` before committing.

## How to restore a page

1. Copy the archived folder back to `<category>/<id>/`.
2. Restore or update its entry in `registry.js` with `status: 'live'`.
3. Run `npm run check`.

## Current archive

- `archive/guides/starting-a-new-season-s1-s2/` — Original Season 1 & 2 *Starting a New Season* guide (replaced on 2026-12-18 by the Season 3 starter guide from `feature/season-3-guide-handoff`).
