# Arcana Lite — Branch and Tool Implementation Process

**Status:** Required workflow  
**Applies to:** Every new tool, tool revision, shared UI change, and release.

## 1. Branch roles

| Branch | Purpose | What belongs here | Deployment |
| --- | --- | --- | --- |
| `main` | Stable release | Only reviewed, accepted releases | Public GitHub Pages site |
| `test` | Integrated staging | Tools that have passed their individual feature review and are being tested together | Never deploys to the public site |
| `feature/<tool>-<task>` | Isolated implementation | One tool or one clearly bounded change | Never deploys |

Examples: `feature/upgrade-costs`, `feature/classic-pathfinder`, `fix/ml-xp-mobile-layout`.

**Never develop directly on `main` or `test`.** Create feature branches from the latest `test`. Never copy files between branches or overwrite a working build with a downloaded ZIP. Use Git branches and pull requests so every change has a visible diff and history.

## 2. The lifecycle for every tool

### Stage A — Define before coding

Create a short tool brief before implementation. It must state:

- Tool name, purpose, intended users and exact scope.
- What the tool must do and what it must not do.
- Inputs, outputs, formulas, data dependencies and expected behavior.
- Source of every game-data value, with game version/config date where known.
- Which values are verified, estimated, inferred or unknown.
- Whether it can run entirely in the browser or needs a backend (Arcana Lite is static; backend-dependent features are out of scope unless the architecture is deliberately changed).
- Files/modules it is expected to touch and how it will integrate with the existing shell.
- Acceptance checks, including phone-sized layout and representative calculations.

If a required source is missing or ambiguous, stop and record the gap. Do not fill it with a guess.

### Stage B — Create one isolated branch

1. Fetch the latest `test` branch.
2. Create `feature/<tool>-<task>` from `test`.
3. Implement only the approved tool brief.
4. Do not start another tool implementation on the same branch.
5. Keep shared shell changes small and explain why they are needed.

A tool may use its own modules and styles (prefer a self-contained folder such as `src/tools/<tool-id>/`). Shared navigation, design tokens, persistence conventions and utilities belong in shared modules only when genuinely reusable.

### Stage C — Verify the tool

Before opening a pull request:

- Run `npm test` and add regression tests for the new behavior.
- Test boundary values, empty/invalid inputs, rounding, and error states.
- Verify source data and formula provenance; label estimates in both UI and documentation.
- Check for accidental API/backend/CDN dependencies. Do not add one without an explicit architecture decision.
- Check keyboard access, labels, focus states and readable error messages.
- Test at phone width (390 × 844 baseline) and a wider desktop layout.
- Test the actual browser flow, not just isolated calculation functions.
- Check browser console/network for errors and unexpected external requests.
- Confirm existing tools still work and no unrelated files were changed.
- Update the README/tool documentation and the tool inventory.

For a Codespaces preview, open a Codespace on the feature branch, run `npm test`, then run `python3 -m http.server 8080`. Open the forwarded port in the browser. This is a preview of the feature branch; it does not publish to the live Pages site.

### Stage D — Feature pull request into test

Open a PR with:

- **Base:** `test`
- **Compare:** `feature/<tool>-<task>`
- A concise explanation of scope and behavior.
- Source/provenance notes and all known limitations.
- Test evidence, including phone-width browser testing.
- A list of changed files and any migration/compatibility impact.

Do not merge until the diff has been reviewed and the required CI test job passes. Fix issues on the same feature branch; the PR updates automatically.

After the PR is accepted, merge it into `test`. Delete the feature branch only after the merge is confirmed. Do not merge feature PRs directly into `main`.

### Stage E — Integrated staging review

The `test` branch is the integrated candidate. Verify:

- The new tool works alongside every existing tool.
- Navigation, layout, shared styles and persistence do not conflict.
- No existing tool regressed.
- All relevant automated tests pass.
- The integrated branch is the version actually reviewed.

If anything fails, fix it on a new `fix/<tool>-<issue>` branch from the latest `test`, then PR it back into `test`. Do not patch `main` to make the staging build appear fixed.

### Stage F — Release to main

When the integrated `test` branch is approved:

1. Open a PR with **base `main`** and **compare `test`**.
2. Review the complete release diff, not just the latest tool.
3. Confirm the CI test job passes.
4. Confirm the PR contains only intended, already-staged changes.
5. Obtain the owner's explicit release approval (for example, **“Merge #12”**).
6. Merge the PR.
7. The Pages workflow tests again and deploys only after tests pass on `main`.
8. Verify the public site after deployment and record the deployed commit SHA.
9. Keep `test` aligned with `main` after release before starting the next feature. If it has accumulated newer work, do not reset it; reconcile through GitHub PRs.

**A green CI run is not release approval.** Never merge or deploy to `main` merely because tests pass.

## 3. Data and implementation rules

- Keep verified game data separate from estimates, inferences and raw observations.
- Every data file needs a source/version/date note. Preserve raw source references.
- Never silently update game data because a value “looks wrong”.
- Do not claim a formula is exact unless the server formula or sufficiently complete evidence proves it.
- Do not remove or rename existing storage keys without an explicit migration plan and tests.
- Use relative asset/module paths so the site works under the GitHub Pages project path.
- No external runtime dependency unless approved and documented.
- Do not combine unrelated tool rewrites in one feature branch or PR.

## 4. Required repository protections

Configure these in GitHub **Settings → Rules → Rulesets** (or branch protection settings):

### `main`
- Require pull requests before merging.
- Require the `test` status check.
- Require the branch to be up to date before merging, if practical.
- Block force pushes and branch deletion.
- Do not allow direct pushes as the normal workflow.

### `test`
- Require pull requests before merging.
- Require the `test` status check.
- Block force pushes and branch deletion.
- Feature branches merge here; release PRs flow from here to `main`.

If GitHub does not expose a required check until it has run once, run the workflow on a PR first, then select the check named `test`.

## 5. Recovery rules

- If a feature breaks, close or fix its PR; do not copy an older folder over the branch.
- If `test` is broken, revert the offending PR on `test` or fix forward with a dedicated branch.
- If `main` is broken, stop further releases, identify the exact bad commit, and prepare a reviewed revert PR. Do not force-push or rewrite history.
- If branches drift, compare commits and merge through PRs. Never guess which build is newest based on file timestamps or ZIP names.

## 6. Definition of done for a tool

A tool is not complete merely because it renders. It is complete when its scope is met, data provenance is documented, calculations are tested, browser behavior is checked on mobile and desktop, existing tools remain intact, the feature PR is merged into `test`, and the integrated staging candidate passes review. It becomes a live tool only after the separate `test` → `main` release approval and successful Pages deployment.
