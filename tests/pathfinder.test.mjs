import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  aggregateMaterialCosts, calculateUpgrade, clampQuantity, getAwakeningMaxLevel,
  getAwakeningRankOptions, getPathfinderSteps, getProgressionSteps, getTierMaxRank, groupMaterialCosts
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
test("Expected and Highest stay unavailable without recipe-specific pity and refund data", () => {
  const result = calculateUpgrade(recipes, materials, monsters, { tier: 1, rank: 0 }, { tier: 2, rank: 1 }, 1);
  assert.equal(result.lowest.available, true);
  assert.equal(result.expected.available, false);
  assert.equal(result.highest.available, false);
  assert.match(result.expected.reason, /pity/);
  assert.match(result.highest.reason, /retry cap/);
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
