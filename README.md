# Arcana Lite — ML XP

A compact, static companion tool for IdleArc. This repository is the public GitHub Pages home for Arcana Lite.

## Included

- Standalone responsive Monster Level XP planner.
- Browser-only localStorage persistence using the existing `arcana-pathfinder-ml-xp-v1` key.
- No API calls, backend, account, CDN, external font, or third-party runtime dependency.
- Node built-in test suite and GitHub Actions workflow.

The calculation module was copied unchanged from `fytchx/Arcana/src/pathfinder-ml-xp.js` at Arcana main commit `540edc1ab6742e2d26d691019831850ad382ff20`.

## Evidence and model limits

This is an empirical estimate, not an extracted server formula.

- Model range: ML 1–500.
- Early ML values include player reports; some displayed values were rounded.
- ML 43–183 is provisional interpolation with sparse observations.
- ML 185–500 uses the screenshot-calibrated polynomial documented in the Arcana source research.
- The high-range screenshot set contains 33 unique observations. ML 450 is **not** a direct screenshot observation; it is interpolated between ML 420 and ML 482.
- The model assumes progression ML equals fighting ML.
- Auto farming follows the highest standard biome unlocked at each progression ML. Fixed biome is available when the player cannot one-shot the newly unlocked biome.
- Ideal ETA assumes one ML XP-awarding kill per second with no downtime, one-shot kills, and no Frenzy XP.
- Elemental Conflux and Convergence are not modeled.
- Standard biome unlock values were compared against the latest Hub-indexed config `2026-11-13-009`; all 12 standard unlock levels still match. This is the latest indexed evidence, not a claim that the live server cannot have changed since capture.

The UI keeps approximate markers and warnings visible. Do not relabel these outputs as exact or verified server values.

## Run locally

Requires Node.js 20+ for tests. The site itself is plain static HTML/CSS/JS.

```bash
npm test
```

For a local preview, serve this directory with any static file server, for example:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`.

## GitHub Pages

The included workflow tests every push and pull request. It deploys the repository root from `main`. Enable Pages with **Settings → Pages → Build and deployment → Source → GitHub Actions**. No secrets or backend variables are required.

## Scope

This is the first Arcana Lite tool. Upgrade Costs and the Classic Pathfinder slider are not included yet; those depend on a separate recipe-source review and static dataset preparation.
