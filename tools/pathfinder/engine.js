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
  return { id, label, kind, successChance: Number.isFinite(fail) ? Math.max(0, Math.min(100, (1 - fail) * 100)) : null, materials: recipeMaterials(recipe) };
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
export function getProgressionSteps(recipes, start, target) {
  const startTier = Number(start.tier), targetTier = Number(target.tier);
  const startRank = Number(start.rank), targetRank = Number(target.rank);
  if (!Number.isInteger(startTier) || !recipes.tiers?.[String(startTier)]) throw new RangeError("Unknown starting rarity.");
  if (!Number.isInteger(targetTier) || !recipes.tiers?.[String(targetTier)]) throw new RangeError("Unknown target rarity.");
  if (!Number.isInteger(startRank) || startRank < 0 || startRank > getTierMaxRank(recipes, startTier)) throw new RangeError("Starting rank is outside the selected rarity.");
  if (!Number.isInteger(targetRank) || targetRank < 0 || targetRank > getTierMaxRank(recipes, targetTier)) throw new RangeError("Target rank is outside the selected rarity.");
  if (targetTier < startTier || (targetTier === startTier && targetRank < startRank)) throw new RangeError("Target progression must not be below the starting progression.");
  const steps = [];
  for (let tier = startTier; tier <= targetTier; tier++) {
    const tierData = recipes.tiers[String(tier)];
    const from = tier === startTier ? startRank : 0;
    const to = tier === targetTier ? targetRank : Number(tierData.max_level) || 0;
    for (const row of tierData.rows || []) {
      if (Number(row.current) >= from && Number(row.target) <= to) {
        steps.push(makeStep("tier-" + tier + "-" + row.target, "T" + tier + " " + tierData.name + " +" + row.current + "→+" + row.target, row, "tier-level"));
      }
    }
    if (tier < targetTier) {
      const gate = (recipes.tier_upgrades || []).find(row => Number(row.from_tier) === tier && Number(row.to_tier) === tier + 1);
      if (gate) {
        const nextName = recipes.tiers?.[String(tier + 1)]?.name || "Tier " + (tier + 1);
        steps.push(makeStep("tier-up-" + (tier + 1), "Tier-Up T" + tier + "→T" + (tier + 1) + " (" + nextName + ")", gate, "tier-up"));
      }
    }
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
export function calculateUpgrade(recipes, materials, monsters, start, target, quantity = 1) {
  const count = clampQuantity(quantity), steps = getProgressionSteps(recipes, start, target);
  return {
    steps, quantity: count,
    lowest: { available: true, label: "One successful attempt per step", materials: aggregateMaterialCosts(steps, materials, monsters, count) },
    expected: { available: false, reason: "Recipe-specific pity thresholds and failure-refund behavior are not available in the current dataset." },
    highest: { available: false, reason: "No verified retry cap or finite upper bound is available in the current dataset." }
  };
}
