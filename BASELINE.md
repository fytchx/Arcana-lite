# Arcana Lite — Stable Baseline

**Baseline established:** 2026-12-04  
**Repository:** [fytchx/Arcana-lite](https://github.com/fytchx/Arcana-lite)  
**Production branch:** `main`  
**Integrated staging branch:** `test`

## Baseline contents

The initial baseline is the static Monster Level XP planner and its supporting shell:

- Responsive static HTML/CSS/JavaScript app.
- ML XP calculation engine copied unchanged from Arcana main at `540edc1ab6742e2d26d691019831850ad382ff20`.
- Browser localStorage persistence using `arcana-pathfinder-ml-xp-v1`.
- Node built-in regression tests.
- GitHub Pages workflow: tests on feature/test/main pushes and PRs; deploy job is restricted to pushes on `main`.

## Baseline source commit

`9a38b64eac662b8873d34f3ecb460b1625928dd8` — original engine preservation commit and initial stable source snapshot.

## Validation

- GitHub Actions run `47452419321`: Node test job passed.
- After Pages was enabled by the repository owner, the deployment job was rerun and passed.
- This establishes a working initial deploy pipeline. It does not prove the empirical ML XP model is exact; its documented limitations remain in `README.md`.

## Release boundary

- `main` is the public release branch.
- `test` starts from this baseline and is the integrated staging branch.
- Feature branches must start from `test` and target `test`.
- Only a reviewed and explicitly approved `test` → `main` PR may release new tools.

See [Branch and Tool Implementation Process](docs/BRANCH-AND-RELEASE-PROCESS.md) for the mandatory workflow.
