# Arcana Lite — Development Notes

These notes are practical context for contributors and AI tools. They are not a rigid ruleset; the owner controls what is merged and released.

## Current repository

- `main` is the current source of truth and the intended public release branch.
- The repository is a static, mobile-first companion site. Keep tools browser-only unless the owner explicitly approves a backend or external runtime dependency.
- The current site uses `registry.js`, the shared `core/` shell, and independent pages under `tools/`, `info/`, and `guides/`.
- The old `test` branch is based on an earlier architecture and has diverged from `main`. Do not use it as a staging base until it has been deliberately reconciled with the current registry-based site.
- Start new feature branches from the latest `main` and target `main` with a focused pull request.

## Before changing a tool or guide

- Read `START-HERE.md`, `README.md`, and the relevant tool/data documentation.
- Check `fytchx/IdleArc-Hub` for current decisions and verified source data when working on IdleArc mechanics.
- Keep official verified data, player-tested observations, estimates, and strategic recommendations clearly distinguished.
- Do not invent missing values or mechanics. Record unknowns and their source/version.
- Keep the app lightweight and usable on Android phone screens.

## Checks and compatibility

- Run `npm run check` after changes; inspect `package.json` for any additional relevant tests.
- Check the actual affected browser flow at phone width, not only the data or calculation code.
- Preserve existing share/import compatibility and local saved data unless a migration is explicitly planned and tested.
- Do not silently replace newer pages, tools, or assets with content from an older branch.
- Keep raw captures and private identifiers out of the public repository. Export only reviewed, sanitized static data.

## Release boundary

- A passing check is evidence of validation, not release approval.
- The owner explicitly authorizes merges and public releases.
- Before claiming a GitHub Pages deployment, verify the repository's actual Pages configuration and latest deployment status.
- Never deploy Arcana Next, change Railway data, or publish Fandom edits as part of an Arcana Lite change unless separately authorized.
