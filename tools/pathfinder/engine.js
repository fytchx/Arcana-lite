function addMaterial(target, slug, quantity) {
  const amount = Number(quantity) || 0;
  if (!slug || amount <= 0) return;
  target[slug] = (target[slug] || 0) + amount;
}
export function getTierOptions(recipes) {
  return Object.entries(recipes.tiers || {}).map(([id, tier]) => ({ id: Number(id), name: tier.name, maxRank: Number(tier.max_level) || 0 })).sort((a, b) => a.id - b.id);
}
export function getTierMaxRank(recipes, tier) {
  return Number(recipes.tiers?.[String(tier)]?.max_level) || 0;
}
export function getAwakeningRankOptions(recipes) {
  return Object.keys(recipes.awaken?.rows || {}).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
}
export function getAwakeningMaxLevel(recipes, awakeningRank) {
  const rows = recipes.awaken?.rows?.[String(awakeningRank)] || [];
  return Math.max(0, ...rows.map(row => Number(row.target) || 0));
}
export function clampQuantity(value) {
  const n = Math.floor(Number(value) || 1);
  return Math.max(1, Math.min(11, n));
}
export function recipeMaterials(recipe) {
  const out = {};
  if (!recipe || typeof recipe !== "object") return out;
  addMaterial(out, recipe.fragment_slug, recipe.fragments);
  addMaterial(out, recipe.essence?.slug, recipe.essence?.quantity);
  for (const [slug, quantity] of Object.entries(recipe.monster_materials || {})) addMaterial(out, slug, quantity);
  for (const item of recipe.extra_materials || []) addMaterial(out, item.slug, item.quantity);
  for (const item of recipe.materials || []) addMaterial(out, item.slug, item.quantity);
  return out;
}
function makeStep(id, label, recipe, kind) {
  const fail = Number(recipe?.fail);
  const failChance = Number.isFinite(fail) ? Math.max(0, Math.min(1, fail)) : null;
  const gold = Number.isFinite(recipe?.gold) ? recipe.gold : null;
  return { id, label, kind, failChance, successChance: failChance === null ? null : (1 - failChance) * 100, materials: recipeMaterials(recipe), gold };
}
export function getPathfinderSteps(recipes, selection) {
  const tier = Math.max(1, Number(selection.tier) || 1);
  const rank = Math.max(0, Number(selection.rank) || 0);
  if (selection.awakened) {
    const awakeningRank = Math.max(1, Number(selection.awakeningRank) || 1);
    const steps = [];
    const gate = (recipes.awaken?.transitions || []).find(row => Number(row.rank) === awakeningRank);
    const level = (recipes.awaken?.rows?.[String(awakeningRank)] || []).find(row => Number(row.target) === rank);
    if (gate) steps.push(makeStep("awakening-gate-" + awakeningRank, "Awakening Rank-Up → A" + awakeningRank, gate, "awakening-gate"));
    if (level) steps.push(makeStep("awakening-" + awakeningRank + "-" + rank, "Awaken A" + awakeningRank + " +" + level.current + "→+" + level.target, level, "awakening-level"));
    return steps;
  }
  if (rank === 0) {
    if (tier <= 1) return [];
    const gate = (recipes.tier_upgrades || []).find(row => Number(row.to_tier) === tier);
    return gate ? [makeStep("tier-up-" + tier, "Tier-Up → T" + tier + " (" + (recipes.tiers?.[String(tier)]?.name || "Tier " + tier) + ")", gate, "tier-up")] : [];
  }
  const row = (recipes.tiers?.[String(tier)]?.rows || []).find(item => Number(item.target) === rank);
  return row ? [makeStep("tier-" + tier + "-" + rank, "T" + tier + " " + recipes.tiers[String(tier)].name + " +" + row.current + "→+" + row.target, row, "tier-level")] : [];
}
/* Progression runs T1…T6, then A1…A30. A position is { tier, rank } for a normal
 * item or { awakened: true, awakeningRank, rank } for an awakened one. Each stage is
 * entered through its gate (Tier-Up or Awakening Rank-Up) at +0. */
export function getProgressionStages(recipes) {
  const tiers = getTierOptions(recipes).map(t => ({ kind: "tier", id: t.id, max: t.maxRank, name: t.name }));
  const awaken = getAwakeningRankOptions(recipes).map(id => ({ kind: "awaken", id, max: getAwakeningMaxLevel(recipes, id), name: "A" + id }));
  return [...tiers, ...awaken];
}
function stageIndex(stages, position) {
  const awakened = Boolean(position.awakened);
  const id = Number(awakened ? position.awakeningRank : position.tier);
  return stages.findIndex(s => s.kind === (awakened ? "awaken" : "tier") && s.id === id);
}
function stageGate(recipes, stages, index) {
  const stage = stages[index];
  if (stage.kind === "tier") {
    const gate = (recipes.tier_upgrades || []).find(row => Number(row.to_tier) === stage.id);
    return gate ? makeStep("tier-up-" + stage.id, "Tier-Up T" + (stage.id - 1) + "→T" + stage.id + " (" + stage.name + ")", gate, "tier-up") : null;
  }
  const gate = (recipes.awaken?.transitions || []).find(row => Number(row.rank) === stage.id);
  return gate ? makeStep("awakening-gate-" + stage.id, "Awakening Rank-Up → A" + stage.id, gate, "awakening-gate") : null;
}
function stageRows(recipes, stage) {
  if (stage.kind === "tier") {
    const tier = recipes.tiers[String(stage.id)];
    return (tier.rows || []).map(row => ({ row, step: makeStep("tier-" + stage.id + "-" + row.target, "T" + stage.id + " " + tier.name + " +" + row.current + "→+" + row.target, row, "tier-level") }));
  }
  return (recipes.awaken?.rows?.[String(stage.id)] || []).map(row => ({ row, step: makeStep("awakening-" + stage.id + "-" + row.target, "Awaken A" + stage.id + " +" + row.current + "→+" + row.target, row, "awakening-level") }));
}
export function getProgressionSteps(recipes, start, target) {
  const stages = getProgressionStages(recipes);
  const from = stageIndex(stages, start), to = stageIndex(stages, target);
  const startRank = Number(start.rank), targetRank = Number(target.rank);
  if (from < 0) throw new RangeError(start.awakened ? "Unknown starting awakening rank." : "Unknown starting rarity.");
  if (to < 0) throw new RangeError(target.awakened ? "Unknown target awakening rank." : "Unknown target rarity.");
  if (!Number.isInteger(startRank) || startRank < 0 || startRank > stages[from].max) throw new RangeError("Starting rank is outside the selected rarity.");
  if (!Number.isInteger(targetRank) || targetRank < 0 || targetRank > stages[to].max) throw new RangeError("Target rank is outside the selected rarity.");
  if (to < from || (to === from && targetRank < startRank)) throw new RangeError("Target progression must not be below the starting progression.");
  const steps = [];
  for (let i = from; i <= to; i++) {
    if (i > from) { const gate = stageGate(recipes, stages, i); if (gate) steps.push(gate); }
    const low = i === from ? startRank : 0, high = i === to ? targetRank : stages[i].max;
    for (const { row, step } of stageRows(recipes, stages[i])) if (Number(row.current) >= low && Number(row.target) <= high) steps.push(step);
  }
  return steps;
}
export function aggregateMaterialCosts(steps, materials, monsters, quantity = 1) {
  const count = clampQuantity(quantity), totals = {};
  for (const step of steps || []) for (const [slug, amount] of Object.entries(step.materials || {})) addMaterial(totals, slug, amount * count);
  return Object.entries(totals).map(([slug, amount]) => {
    const material = materials?.[slug] || { name: slug, type: "other", tier: "0" };
    const source = monsters?.[slug] || null;
    return { slug, name: material.name || slug, type: material.type || "other", tier: Number(source?.tier ?? material.tier) || 0, quantity: amount, biome: source?.biome || "", monster: source?.monster || "" };
  }).sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
}
export function groupMaterialCosts(entries) {
  const biomes = new Map(), other = [];
  for (const entry of entries || []) {
    if (!entry.biome || !entry.monster) { other.push(entry); continue; }
    if (!biomes.has(entry.biome)) biomes.set(entry.biome, { name: entry.biome, tier: entry.tier, monsters: new Map() });
    const biome = biomes.get(entry.biome);
    biome.tier = Math.min(biome.tier || entry.tier, entry.tier || biome.tier);
    if (!biome.monsters.has(entry.monster)) biome.monsters.set(entry.monster, []);
    biome.monsters.get(entry.monster).push(entry);
  }
  const sortedBiomes = [...biomes.values()].sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name)).map(b => ({
    name: b.name, tier: b.tier,
    monsters: [...b.monsters.entries()].sort((a, c) => a[0].localeCompare(c[0])).map(([name, mats]) => ({ name, materials: mats.sort((a, c) => a.name.localeCompare(c.name)) }))
  }));
  return { biomes: sortedBiomes, other: other.sort((a, b) => a.name.localeCompare(b.name)) };
}
/* Pity and refund model, carried over from the Season 2 upgrade calculator and
 * re-checked against Season 3 forge results (23% fail left pity at 0.77; 30% of
 * materials refunded on a fail).
 * - Each failed attempt adds successChance x (failChance >= 50% ? 1.5 : 1) to the pity bar.
 * - The pity cap is ceil(1 / that amount); success is guaranteed ON the cap attempt.
 * - A failed attempt refunds 30%, so it costs 70% of the step's materials (rounded). */
export const PITY_MODEL = Object.freeze({ refundPercent: 30, accelerationThreshold: 0.5, accelerationMultiplier: 1.5 });
export const netFailedCost = quantity => Math.round(quantity * (100 - PITY_MODEL.refundPercent) / 100);
export function pityStepModel(failChance) {
  if (failChance === null || !Number.isFinite(failChance) || failChance < 0 || failChance >= 1) return null;
  if (failChance === 0) return { pityCap: 1, maxAttempts: 1, maxFailures: 0, expectedFailures: 0, expectedAttempts: 1 };
  const success = 1 - failChance;
  const pityDelta = success * (failChance >= PITY_MODEL.accelerationThreshold ? PITY_MODEL.accelerationMultiplier : 1);
  const pityCap = Math.max(1, Math.ceil((1 - 1e-12) / pityDelta));
  const maxFailures = pityCap - 1;
  let expectedFailures = 0, stillFailing = 1;
  for (let i = 1; i <= maxFailures; i++) { stillFailing *= failChance; expectedFailures += stillFailing; }
  return { pityCap, maxAttempts: pityCap, maxFailures, expectedFailures, expectedAttempts: 1 + expectedFailures };
}
function scaledSteps(steps, pick) {
  return steps.map(step => {
    const odds = pityStepModel(step.failChance);
    const failures = pick(odds);
    const materials = {};
    for (const [slug, amount] of Object.entries(step.materials)) materials[slug] = amount + netFailedCost(amount) * failures;
    return { ...step, materials };
  });
}
/* Gold: every attempt pays the step's full gold price. Whether a failed attempt
 * refunds any gold is not confirmed, so failed attempts are charged in full. */
export function goldTotal(steps, quantity = 1, failuresOf = () => 0) {
  const count = clampQuantity(quantity);
  let total = 0, missing = 0;
  for (const step of steps || []) {
    if (step.gold === null || step.gold === undefined) { missing++; continue; }
    total += step.gold * (1 + failuresOf(step)) * count;
  }
  return { total: Math.round(total), missingSteps: missing };
}
function roundUp(entries) { return entries.map(item => ({ ...item, quantity: Math.ceil(item.quantity - 1e-9) })); }
export function calculateUpgrade(recipes, materials, monsters, start, target, quantity = 1) {
  const count = clampQuantity(quantity), steps = getProgressionSteps(recipes, start, target);
  const lowest = { available: true, label: "Every step succeeds first try", attempts: steps.length * count, materials: aggregateMaterialCosts(steps, materials, monsters, count), gold: goldTotal(steps, count) };
  const odds = steps.map(step => pityStepModel(step.failChance));
  if (odds.some(item => item === null)) {
    const reason = "Some steps in this range have no recorded success chance.";
    return { steps, quantity: count, lowest, expected: { available: false, reason }, highest: { available: false, reason } };
  }
  const sum = key => odds.reduce((total, item) => total + item[key], 0) * count;
  return {
    steps: steps.map((step, i) => ({ ...step, pityCap: odds[i].pityCap })), quantity: count, lowest,
    expected: { available: true, label: "Average result over many tries", attempts: sum("expectedAttempts"), materials: roundUp(aggregateMaterialCosts(scaledSteps(steps, o => o.expectedFailures), materials, monsters, count)), gold: goldTotal(steps, count, step => pityStepModel(step.failChance).expectedFailures) },
    highest: { available: true, label: "Every attempt fails until pity", attempts: sum("maxAttempts"), materials: aggregateMaterialCosts(scaledSteps(steps, o => o.maxFailures), materials, monsters, count), gold: goldTotal(steps, count, step => pityStepModel(step.failChance).maxFailures) }
  };
}
