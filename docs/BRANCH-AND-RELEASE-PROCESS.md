# Arcana Lite — Development Notes

These notes help future contributors and AIs understand the repository. They are guidance, not a rigid ruleset. The owner decides what gets merged and released.

## Repository and branches

- `main` is the stable public GitHub Pages release.
- `test` is the integrated staging branch and is not published to the public site.
- Short-lived feature branches can be used to isolate work before it is brought into `test`.
- Keep the existing `main` build safe. Do not overwrite it with an unrelated copy or publish staging work accidentally.
- The Pages workflow is intentionally limited to deploying successful pushes to `main`.
- No manual GitHub branch rulesets are required for this project. The owner will review changes and control merges.

## Adding or changing a tool

Before coding, understand the existing tool and its data dependencies. Keep each tool reasonably self-contained so it can be maintained without rewriting the shared shell.

Useful context to record:
- What the tool is intended to do and what is out of scope.
- Which game data, formulas, assets and source versions it uses.
- Which values are verified, estimated, inferred or still unknown.
- Any known limitations or compatibility concerns.
- What was tested, including phone-sized browser behavior.

Prefer local, browser-only functionality. This repository is intended to remain a lightweight static site; do not add a backend or external runtime dependency without discussing the trade-off with the owner.

## Data and source notes

- Preserve links to original sources and keep their provenance visible.
- Do not present estimates or player observations as exact server values.
- Do not fill gaps with guesses. Record missing or ambiguous source data.
- Keep raw source material distinct from cleaned datasets and derived calculations.
- Do not silently change existing localStorage keys or discard saved user settings.

## Testing and previews

- Run `npm test` after relevant code changes.
- Check the actual browser flow, especially on mobile, not only isolated calculations.
- A local static preview can be started with `python3 -m http.server 8080`.
- A Codespaces forwarded port or a local preview does not publish the site.
- Check that existing tools still work after shared shell or style changes.

## Release and recovery

- Review the full change before moving work from `test` to `main`.
- A passing test run is not permission to publish. Wait for the owner's explicit approval.
- After an approved release, confirm the GitHub Pages deployment and record the deployed commit.
- If a change breaks staging, fix or revert that change without replacing unrelated work.
- Avoid force-pushing or rewriting shared branch history.

## Current tool inventory

- **Monster Level XP:** implemented on `main`; outputs are empirical estimates, not a recovered server formula.
- **Upgrade Costs:** planned; the October 17 recipe workbook must be reviewed before its data is treated as verified.
- **Classic Pathfinder:** planned as a separate tool, preserving the original slider-style experience.

These notes should evolve when the project changes. Keep them short and useful rather than turning them into mandatory checklists.
