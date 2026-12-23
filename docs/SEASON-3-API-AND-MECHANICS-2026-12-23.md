# Season 3 Mechanics & Endpoint Reference (2026-12-23)

**Captured:** 2026-12-23 (UTC)  
**Realm:** Seasonal (Season 3)  
**Trust:** `verified` (server-returned values from live play; no request bodies captured)  
**Companion dataset:** `data/forge-and-crafting-s3-2026-12-23.json`

This document records verified Season 3 game mechanics, economy values, event schedules, and API behavior observed during a single Season 3 play session (December 23, 2026, 02:57–03:15 UTC). Personal account, character, and guild identifiers have been omitted.

## 1. Key Mechanics Confirmed

### Attack Damage Formula
From the live `attackDamageBreakdown` payload returned on weapon upgrades and item equips:

1. **Base damage:** `weapon + jewelryFlat + starFlat`
2. **Stage A (additive):** `base × (1 + additivePctSum / 100)`
3. **Final:** `Stage A × multiplicativeProduct + postBaseFlat` (`runeFlat`, `guildFlat`)

Observed example (Warrior weapon upgrade snapshot):
- Base: `687 – 974`
- Additive sum: `+249.59%` (`× 3.4959`) → Stage A `2,402 – 3,405`
- Multiplicative product: `× 13.2875`
- Post-base flat additions: `+71` (`runeFlat`), `+152` (`guildFlat`)
- Final attack range: `34,880 – 48,203`

### Crafting & Reforging
- **Reforging:** Consumes **3 items** per reforge to produce a higher-tier item (e.g., Tier 3 or Tier 4 Level 70 gear). Newly reforged items are immediately eligible to be fed into subsequent reforges.
- **Empty-slot filling:** Follows a 3-step sequence: `fill-empty-slot` (returns `success.affix_fill_started`) → optional `reroll-options` → `select-affix`. Tracks whether a free pick was used (`free_pick_used: true/false`).
- **Affix locks are single-use on full rerolls:** Locking an affix (`lock-affix`) protects that slot through **one** `reroll-all-affixes` call, then resets `is_locked` back to `false`. You must re-lock before rerolling again.
- **Single-slot swaps:** `change-affix` replaces one chosen slot and reported `locks_consumed: 0`.
- **Drop-bonus retype:** `retype-drop-bonus` changes the bonus type (e.g., `fierce` → `thorned`) while keeping the numeric bonus value identical (`8.45` → `8.45` in observed swaps).
- **`roll_quality` behavior:** Appears as a binary flag (`0` or `1`) rather than a continuous percentage on observed rolls. Mid-rolls such as `7` showed `0`, while `10` (and `2` on *of Regeneration*) showed `1`.

### Forge Reference Snapshot
Observed state at `forge_set_tier = 4`, `forge_set_tier_peak = 4`:

| Track | Level / Max | Tier | Pity | Free Picks | Lv Gold | Tier Gold | Drop Bonus Next |
| --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| `weapon_1` | 7 / 19 | 4 (Epic) | 0.9 | 0 | 511 | 3,125 | `6.26` → `6.6` |
| `shield` | 5 / 19 | 4 (Epic) | 0 | 1 | 411 | 3,125 | — |
| `torch` | 0 / 19 | 4 (Epic) | 0 | 0 | 161 | 3,125 | `4.73` → `5` |
| `helmet` | 15 / 19 | 4 (Epic) | 0 | 0 | 911 | 3,125 | `3.18` → `3.3` |
| `chest_armor` | 0 / 24 | 5 (Legendary) | 0 | 0 | 363 | 6,563 | `4.49` → `4.7` |
| `boots` | 0 / 19 | 4 (Epic) | 0 | 1 | 161 | 3,125 | `11.64` → `12.2` |
| `gloves` | 0 / 19 | 4 (Epic) | 0 | 0 | 161 | 3,125 | `3.27` → `3.4` |
| `belt` | 0 / 19 | 4 (Epic) | 0 | 0 | 161 | 3,125 | `7.06` → `7.4` |
| `amulet` | 0 / 19 | 4 (Epic) | 0 | 0 | 161 | 3,125 | `5.81` → `6.1` |
| `ring_1` | 0 / 19 | 4 (Epic) | 0 | 0 | 161 | 3,125 | `5` → `5.3` |
| `ring_2` | 0 / 19 | 4 (Epic) | 0 | 0 | 161 | 3,125 | `5.22` → `5.5` |

All 11 tracks showed `awaken: 0`, `awaken_boosts: {}`, `upgrade_awaken.gold_cost: 0`, and `drop_bonus_enhancement: {level: 0, bonus_pct: 0, next_cost: 1}` in this snapshot.

### Gems, Runes & Salvage
- **Gems:** Single fuse cost `500` gold (3 gems consumed → next rarity); bulk fuse scaled linearly (`1,000` gold for 2 fuses). Unlocking a socket cost `27,627` gold (observed twice in succession).
- **Runes:** Observed `bulk-upgrade` gained `+20` levels for `200,400` dust. Observed `bulk-awaken` awakened `3` runes (`+3` ranks) for `3` cores and `0` gold.
- **Salvage:** Selling 7 items yielded `+4,200` gold, `+7` rubies, and `+14` fragments.

## 2. Events & Guild Boss

### Guild Boss
- **Fight duration:** `30` seconds.
- **Retry:** Enabled, `15` arcstone per retry.
- **Pool arcstone rewards:** 1st `250`, 2nd `200`, 3rd `150`, participant `100`.
- **Ranking:** Top 50 leaderboard returns `rank`, `guild_tag`, `total_damageStr`, and `participants`.

### Winter Festival 2026
- **Christmas shelf:** `2026-12-23T00:00:00Z` to `2027-01-06T00:00:00Z` (open on Dec 23).
- **New Year shelf:** `2026-12-30T00:00:00Z` to `2027-01-06T00:00:00Z`.
- **Shop pricing:**
  - Holiday Bundle: `10,000` arcstone (listed value `16,800`, on sale).
  - Fireworks: `1,200` arcstone (not on sale yet on Dec 23).
  - Northern Lights: listed in `not_for_sale` at `list_at: 20,000`.

### Arcstone Ascent
- Observed exchange ratio: `25` arcstone → `25` ascent points (1:1).
- Daily cache claim returned `40` crafting material types.
- Observed tier progress snapshot: Tier `23` (`44,569 / 45,840`).

## 3. Observed Season 3 API Surface

All paths are relative to `/api`.

| Area | Endpoints Observed |
| --- | --- |
| **Crafting** | `GET /crafting/options/:id`, `GET /crafting/possible-affixes/:id`, `GET /crafting/reforge-eligible/:id`, `GET /crafting/retype-options/:id`, `POST /crafting/change-affix/:id/:id`, `POST /crafting/fill-empty-slot/:id`, `POST /crafting/lock-affix/:id/:id`, `POST /crafting/reforge`, `POST /crafting/reroll-all-affixes/:id`, `POST /crafting/reroll-options/:id`, `POST /crafting/retype-drop-bonus`, `POST /crafting/select-affix/:id` |
| **Forge** | `GET /forge/options`, `POST /forge/upgrade-level/shield`, `POST /forge/upgrade-max/helmet`, `POST /forge/upgrade-max/torch`, `POST /forge/upgrade-max/weapon_1` |
| **Gems** | `POST /gems/fuse`, `POST /gems/fuse/bulk`, `POST /gems/mark-seen`, `POST /gems/socket`, `POST /gems/sockets/unlock`, `POST /gems/unsocket` |
| **Runes** | `POST /runes/bulk-awaken`, `POST /runes/bulk-upgrade`, `POST /runes/mark-seen` |
| **Guild Boss** | `GET /guild-boss/ranking`, `GET /guild-boss/status` |
| **Winter & Ascent** | `GET /winter/hub`, `GET /winter/shop`, `GET /arcstone-ascent/status`, `POST /arcstone-ascent/claim-cache`, `POST /arcstone-ascent/contribute`, `POST /arcstone-ascent/exchange` |
| **Other** | `POST /boss-fight/start`, `POST /combat/tick/select-monsters`, `POST /combat/tick/update-stats`, `POST /daily-missions/:id/claim`, `POST /daily-missions/:id/reroll`, `POST /dungeon/go/8hr`, `POST /equip-item/:id`, `POST /items/mark-seen`, `POST /notices/:id/receipt`, `POST /pet/hatch-batch`, `POST /sell-items`, `POST /trinkets/:id/equip`, `POST /trinkets/seen` |

## 4. Known Quirks & Open Questions

- **`error_code` carries success strings:** HTTP `200` mutation responses return codes like `success.reforge_success`, `success.gem_socketed`, `success.stats_updated`, and `success.retype_bonus_success` inside the `error_code` field. Do not treat a non-empty `error_code` as a failure.
- **`GET /api/forge/awaken/costs` returned `405`:** Expects a different HTTP verb (likely `POST`).
- **Auth required (`401` when unauthenticated):** `GET /api/materials`, `/api/convergence`, `/api/trinkets`, `/api/talismans`, `/api/profile`.
- **Request payloads not yet recorded:** All captured `POST` entries lacked request bodies, so exact request parameter shapes (slot indices, lock flags, bulk counts) remain to be verified before automating or documenting exact client requests.
- **Data to verify next:**
  - Exact Forge awaken gold/material costs once `awaken > 0`.
  - Whether `roll_quality` is strictly binary (`0` / `1`) or tied to a legacy level range.
  - Gem socket unlock cost scaling for sockets 3+.
