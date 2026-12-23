# Pets & Trinkets Build Planner Handoff (Season 3)

Structured data extracted from the December 23, 2026 in-game Codex screenshots for adding **Pets** (and optionally **Trinkets**) to `tools/build-planner/`.

## Files Included
- `data/pets-codex-s3.json` — Pet Codex basics, all 29 pets (element, signature name, stat1/stat2), 6 Natures with Rank-1 mutations, 8 Instincts, and observed sample signature values.
- `data/trinkets-codex-s3.json` — All 16 Trinkets across 5 families (Blade, Pack, Wall, Survivor, Fortune), 8 side lines (Arcforged %), and 3 quality tiers with drop odds.

## Asset Matching Policy
- **No images were cropped or extracted from screenshots.**
- Every stat icon references an **already-extracted SVG** in `assets/icons/stats/`.
- `Dodge Chance` and `Tower Damage` have no dedicated SVG in `assets/icons/stats/` yet (`null`).
- Individual pet and trinket portrait sprites (`portrait`) are **not** present in `Arcana-lite/assets/` yet (`portrait: null`, `portraitStatus: "not_extracted_in_repo"`). Use `assets/icons/ui/paw.svg` as a clean fallback until sprites are extracted and placed in the repo.

## Build Planner Integration Notes
1. Load `data/pets-codex-s3.json` into a new **Pets** tab/section in `tools/build-planner/`.
2. Model a 4-pet team (`teamSize: 4`):
   - Per slot: Pet species (`id`), Nature (`Fierce` | `Feral` | `Thorny` | `Keen` | `Hardy` | `Lucky`), Instinct (one of the 8; each Instinct counts once per team), up to 4 normal mutations (each mutation counts from at most 2 pets per team), and 1 Signature (5th mutation slot, transferable to another pet).
3. Enforce **Element-based Bond & Instinct checks**:
   - `Kin` mutations count per team pet sharing that pet's element.
   - `Rainbow` mutations count distinct elements on the team.
   - `Lone Wolf`: no other team pet shares its element.
   - `One Blood`: all 4 team pets share one element.
   - `Rainbow Pact`: 4 different elements on the team.
   - `Purebred`: pet holds no Bond (`Kin`/`Rainbow`) mutation.
   - `Elder` / `Runt's Luck`: strictly highest / lowest rank on the team.
   - `Twin Soul`: holds its own Signature (x2).
   - `Specialist`: 4 of 5 mutations match its Nature (all x1.2).
4. Keep **Ameba** flagged in UI/data notes: it carried over from `tools/pet-planner/tool.js` and did not appear in the 2026-12-23 Extra Hit / Double Damage filter screenshots.


## Build Planner implementation — feature branch

Work has started on `feature/pet-trinket-planner` from the current `main` head. It is not merged or deployed.

- Adds Pets and Trinkets as separate Build Planner tabs. Trinkets remain distinct from the 11 normal equipment slots.
- Pet team state contains four slots, species, Nature, Instinct, an optional pet-rank input for Elder/Runt's Luck checks, up to four normal mutations selected from the full Codex mutation pool, and a transferable Signature selection (the fifth mutation position). Nature changes mutation find frequency; it does not restrict which mutations can be selected.
- The editor checks duplicate Instincts, the two-pet mutation cap (including transferred Signatures), element conditions for Lone Wolf / One Blood / Rainbow Pact, Purebred, Twin Soul, Specialist, and strict highest/lowest rank conditions when all four ranks are entered.
- The editor exposes all 22 Codex-listed mutation options on every pet, showing each Rank-1 value and its source Nature. It also shows live Kin/Rainbow counts. It does not extrapolate mutation rank scaling. Specialist is only fully confirmed when all four normal mutation slots match the pet's Nature because the Codex data does not classify a Signature by Nature; otherwise the check stays explicitly incomplete. Repeated Signatures count toward the same two-pet team mutation cap.
- Trinket state contains three separate slots, Codex trinket selection, quality tier, and side-line selections. Slot 3 is marked as unlocking at ML 185. The editor records choices but does not calculate combat effects.
- Pet and Trinket state are included in the existing optional `pets` and `equip` share sections, preserving the compact `#b2` format and partial-import behavior.
- Ameba remains visibly marked as prior-planner data, not confirmed in the current Codex capture. Updraft's obscured percentage remains flagged for verification.
- No account/login features or backend were added.

The feature branch requires CI passed on implementation commit `ea4bdd051722a89576fa53670b445eadd001cb40` (run [51324798357](https://github.com/fytchx/Arcana-lite/actions/runs/51324798357)); phone-width browser review is still required before it is considered ready. Do not merge or publish without owner approval.
