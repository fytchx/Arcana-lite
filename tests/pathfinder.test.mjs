import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  aggregateMaterialCosts, calculateUpgrade, clampQuantity, getAwakeningMaxLevel,
  getAwakeningRankOptions, getPathfinderSteps, getProgressionSteps, getTierMaxRank, groupMaterialCosts,
  netFailedCost, pityStepModel
} from "../tools/pathfinder/engine.js";
const readJson = async name => JSON.parse(await readFile(new URL("../data/pathfinder/" + name, import.meta.url), "utf8"));
const [manifest, recipes, materials, monsters] = await Promise.all([
  readJson("manifest.json"), readJson("recipes.json"), readJson("materials.json"), readJson("monsters.json")
]);
test("dataset coverage is explicit and data-driven", () => {
  assert.equal(manifest.schemaVersion, 1);
  assert.deepEqual(Object.keys(recipes.tiers).map(Number).sort((a,b)=>a-b), manifest.coverage.rarityTiers);
  assert.deepEqual(getAwakeningRankOptions(recipes), manifest.coverage.awakeningRanks);
  assert.equal(getTierMaxRank(recipes, 6), Number(recipes.tiers["6"].max_level));
  assert.equal(getAwakeningMaxLevel(recipes, 1), manifest.coverage.awakeningLevels["1"]);
  assert.match(manifest.coverage.beyondA30, /Not included/);
});
test("Pathfinder returns the exact first Normal upgrade recipe", () => {
  const [step] = getPathfinderSteps(recipes, { tier: 1, rank: 1, awakened: false });
  assert.equal(step.label, "T1 Normal +0→+1");
  assert.equal(step.successChance, 100);
  assert.equal(step.materials["iron-fragment"], 1);
  assert.equal(step.materials["grubs-eye"], 2);
});
test("Pathfinder rank zero shows the tier transition recipe", () => {
  const [step] = getPathfinderSteps(recipes, { tier: 2, rank: 0, awakened: false });
  assert.equal(step.kind, "tier-up");
  assert.equal(step.materials["uncommon-essence"], 1);
  assert.equal(step.materials["ogre-bone"], 5);
});
test("Awakened Pathfinder reads the selected Awakening gate and level from data", () => {
  const steps = getPathfinderSteps(recipes, { tier: 6, rank: 1, awakened: true, awakeningRank: 1 });
  assert.equal(steps.length, 2);
  assert.equal(steps[0].materials["eternal-sigil"], 3);
  assert.equal(steps[0].materials["warlord-totem"], 8);
  assert.equal(steps[1].materials["infernal-fragment"], 4);
  assert.equal(steps[1].materials["abyssal-ember"], 1);
  assert.equal(steps[1].successChance, 75);
});
test("progression calculation includes intermediate ranks and tier transitions", () => {
  const steps = getProgressionSteps(recipes, { tier: 1, rank: 3 }, { tier: 2, rank: 1 });
  assert.deepEqual(steps.map(step => step.kind), ["tier-level", "tier-up", "tier-level"]);
  assert.deepEqual(steps.map(step => step.label), ["T1 Normal +3→+4", "Tier-Up T1→T2 (Uncommon)", "T2 Uncommon +0→+1"]);
});
test("quantity scaling preserves exact integer material costs", () => {
  const result = calculateUpgrade(recipes, materials, monsters, { tier: 1, rank: 3 }, { tier: 2, rank: 1 }, 4);
  const totals = Object.fromEntries(result.lowest.materials.map(item => [item.slug, item.quantity]));
  assert.equal(totals["iron-fragment"], 16);
  assert.equal(totals["uncommon-essence"], 4);
  assert.equal(totals["steel-fragment"], 4);
  assert.equal(result.quantity, 4);
});
test("pity model matches verified attempt caps", () => {
  assert.equal(pityStepModel(0).pityCap, 1);
  assert.equal(pityStepModel(0.23).pityCap, 2); // S3 forge: one fail left pity at 0.77
  assert.equal(pityStepModel(0.785).pityCap, 4); // S2 A4 +27→+28 game UI
  assert.ok(Math.abs(pityStepModel(0.23).expectedFailures - 0.23) < 1e-9);
  assert.equal(pityStepModel(null), null);
  assert.equal(netFailedCost(135), 95); // 30% refunded on a fail
});
test("Expected and Highest add refunded failed attempts on top of Lowest", () => {
  const result = calculateUpgrade(recipes, materials, monsters, { tier: 1, rank: 0 }, { tier: 5, rank: 0 }, 2);
  assert.equal(result.expected.available, true);
  assert.equal(result.highest.available, true);
  const byMode = mode => Object.fromEntries(result[mode].materials.map(item => [item.slug, item.quantity]));
  const low = byMode("lowest"), mid = byMode("expected"), high = byMode("highest");
  for (const slug of Object.keys(low)) {
    assert.ok(mid[slug] >= low[slug] && high[slug] >= mid[slug], slug);
    assert.ok(Number.isInteger(mid[slug]) && Number.isInteger(high[slug]), slug);
  }
  assert.ok(result.highest.attempts >= result.expected.attempts && result.expected.attempts >= result.lowest.attempts);
});
test("material totals group monster drops by biome and monster", () => {
  const [step] = getPathfinderSteps(recipes, { tier: 1, rank: 1 });
  const grouped = groupMaterialCosts(aggregateMaterialCosts([step], materials, monsters, 1));
  const verdant = grouped.biomes.find(item => item.name === "Verdant Woods");
  assert.ok(verdant);
  assert.ok(verdant.monsters.some(monster => monster.name === "Forest Grub"));
  assert.ok(grouped.other.some(item => item.slug === "iron-fragment"));
});
test("quantity is constrained to 1–11", () => {
  assert.equal(clampQuantity(0), 1);
  assert.equal(clampQuantity(4.9), 4);
  assert.equal(clampQuantity(99), 11);
});
test("invalid downward progression is rejected", () => {
  assert.throws(() => getProgressionSteps(recipes, { tier: 3, rank: 4 }, { tier: 2, rank: 5 }), /must not be below/);
});
test("awakened ranges run through every A-rank level and the next Rank-Up", () => {
  const steps = getProgressionSteps(recipes, { awakened: true, awakeningRank: 7, rank: 0 }, { awakened: true, awakeningRank: 8, rank: 0 });
  assert.equal(steps.length, 31);
  assert.equal(steps.at(-1).label, "Awakening Rank-Up → A8");
  const bridge = getProgressionSteps(recipes, { tier: 6, rank: getTierMaxRank(recipes, 6) }, { awakened: true, awakeningRank: 1, rank: 1 });
  assert.deepEqual(bridge.map(s => s.kind), ["awakening-gate", "awakening-level"]);
  assert.throws(() => getProgressionSteps(recipes, { awakened: true, awakeningRank: 2, rank: 0 }, { tier: 6, rank: 1 }), /must not be below/);
});

test("upgrade gold matches live forge readings", async () => {
  const { goldTotal } = await import("../tools/pathfinder/engine.js");
  assert.equal(recipes.tiers["5"].rows[13].gold, 1825);
  assert.equal(recipes.tiers["4"].rows[0].gold, 161);
  assert.equal(recipes.awaken.rows["20"][18].gold, 8985054);
  assert.equal(recipes.awaken.rows["7"][13].gold, 517800);
  assert.equal(recipes.tier_upgrades[4].gold, 6563);
  assert.deepEqual(goldTotal([{ gold: 100 }, { gold: null }, { gold: 50 }], 2, s => (s.gold === 100 ? 1 : 0)), { total: 500, missingSteps: 1 });
  const r = calculateUpgrade(recipes, materials, monsters, { awakened: true, awakeningRank: 20, rank: 18 }, { awakened: true, awakeningRank: 20, rank: 20 }, 1);
  assert.equal(r.lowest.gold.total, 8985054 + 9408434);
  assert.ok(r.highest.gold.total >= r.expected.gold.total && r.expected.gold.total >= r.lowest.gold.total);
});
