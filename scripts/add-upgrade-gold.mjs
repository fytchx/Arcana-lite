// Adds the gold price of each upgrade step to data/pathfinder/recipes.json.
// Source: the public game config (GET https://idlearc.com/api/config/game), itemization + gold.fixed_prices.
// Usage: node scripts/add-upgrade-gold.mjs <path-to-config.json>
//
// Formulas (checked against live forge readings, see manifest.json -> gold):
//   level step at +L (L -> L+1), tier T:  round(level_upgrade_costs[T] / fixed.tier[T] * (1 + growth * (L + 1)))
//   awakened level step at A, +L:         round(X_A * (1 + growth * (L + 1)))
//     X_A = level_upgrade_costs[6] * gold_base_factor * gold_multiplier_per_awaken^A / D_A
//     D_A = fixed.awaken, then x (gold_multiplier_per_awaken / awaken_growth.rate) per rank from awaken_growth.from
//   tier-up into T+1:                     round(tier_upgrade_costs[T] / fixed.tier_up[T])
//   Awakening Rank-Up gold: unknown (no live reading), left null.
import { readFileSync, writeFileSync } from "node:fs";

const configPath = process.argv[2];
if (!configPath) { console.error("Usage: node scripts/add-upgrade-gold.mjs <config.json>"); process.exit(1); }
const config = JSON.parse(readFileSync(configPath, "utf8"));
const it = config.itemization, fixed = config.gold.fixed_prices, lu = it.awaken.level_upgrade;
const growth = it.level_cost_growth_rate;
const recipesPath = new URL("../data/pathfinder/recipes.json", import.meta.url);
const recipes = JSON.parse(readFileSync(recipesPath, "utf8"));

const levelGold = (tier, level) => Math.round(it.level_upgrade_costs[tier] / fixed.tier[tier] * (1 + growth * (level + 1)));
function awakenBase(rank) {
  const from = fixed.awaken_growth.from, rate = fixed.awaken_growth.rate, mult = lu.gold_multiplier_per_awaken;
  const deflator = fixed.awaken * Math.pow(mult / rate, Math.max(0, rank - from + 1));
  return it.level_upgrade_costs["6"] * lu.gold_base_factor * Math.pow(mult, rank) / deflator;
}
const awakenGold = (rank, level) => Math.round(awakenBase(rank) * (1 + growth * (level + 1)));

for (const [tier, data] of Object.entries(recipes.tiers)) for (const row of data.rows) row.gold = levelGold(tier, row.current);
for (const row of recipes.tier_upgrades) row.gold = Math.round(it.tier_upgrade_costs[row.from_tier] / fixed.tier_up[row.from_tier]);
for (const [rank, rows] of Object.entries(recipes.awaken.rows)) for (const row of rows) row.gold = awakenGold(Number(rank), row.current);
for (const row of recipes.awaken.transitions) row.gold = null;
writeFileSync(recipesPath, JSON.stringify(recipes, null, 2) + "\n");
console.log("Gold added from config version", config.version || "(unknown)");
