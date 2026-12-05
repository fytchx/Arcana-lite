# Arcana Lite

A static, browser-only IdleArc companion tool suite. Public releases are hosted on GitHub Pages; there is no application backend.

## Current tools

- **Monster Level XP** — current-to-target ML XP, kill and ideal-time estimates. See the model limitations below.

## Branches and releases

- `main` — stable public release; the Pages workflow deploys only this branch.
- `test` — integrated staging branch; it never deploys to the public site.
- `feature/<tool>-<task>` — one isolated tool/change, created from `test`, submitted to `test` by PR.

Prefer doing new tool work on a short-lived branch from `test`, then bring the reviewed result back into staging. Keep `main` as the stable public build. Avoid copying whole folders between branches. The owner decides when staged work is ready for an approved release to `main`.

**Contributor notes:** [Development Notes](docs/BRANCH-AND-RELEASE-PROCESS.md).  
**Current stable baseline:** [BASELINE.md](BASELINE.md).

## Run tests

Requires Node.js 20+:

```bash
npm test
```

## Preview a feature branch

In GitHub Codespaces, check out the feature branch, run:

```bash
npm test
python3 -m http.server 8080
```

Open the forwarded port in the Codespaces **Ports** tab. This preview does not change the public site.

For a local preview outside Codespaces, run the same static server from the repository root and open `http://localhost:8080`.

## GitHub Pages

The GitHub Actions workflow runs tests on `main`, `test`, `feature/**`, `fix/**`, and pull requests. The deploy job runs only for a successful push to `main`. Pages should be configured with **Settings → Pages → Build and deployment → Source → GitHub Actions**.

## ML XP model limitations

The ML XP planner is an empirical estimate, not a recovered server formula.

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

Keep approximate markers and warnings visible. Do not describe outputs as exact or server-verified.

## Scope

Upgrade Costs and the Classic Pathfinder slider are not included yet. They require separate source review and static dataset preparation before implementation.
