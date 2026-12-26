// Pet Calculator math. Rules from the game config pet_growth section (data/pet-growth-s3.json).
// Pet rank R = rarity index (Common 1 … Legendary 5) + Stars.
// Cycle cost C(R): 50 × 1.5^(R−1) rounded half-up up to R10 (1,922), then 1,922 + 38 × (R − 10).
// A cycle is 5 steps of ceil(C / 5); the 5th step is a Rebirth (+1 rarity, or +1 Star on Legendary).
// Mutation value = base × (1 + per_rank × g(rank)); g(rank) = rank − 1 up to rank 10, then 9 + 0.5 × (rank − 10).
// per_rank is a share of the base per step, not a flat amount (checked against 200+ live mutation values, 2026-12-26).
// Then × Quality / 100, × units for a Bond, × 2 for a Signature under Twin Soul.

export const RARITY_LABELS = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];

export function cycleCost(d, R) {
  const c = d.cycleCost;
  if (R <= c.switchRank) return Math.floor(c.base * Math.pow(c.growth, R - 1) + 0.5);
  return c.costAtSwitch + c.addedPerRank * (R - c.switchRank);
}
export const stepCost = (d, R) => Math.ceil(cycleCost(d, R) / d.cycleCost.steps);

export function rankLabel(R) {
  if (R <= 5) return RARITY_LABELS[R - 1];
  return `Legendary ${R - 5}★`;
}

/** g(rank): the rank-step growth curve shared by mutations and Instincts. */
export function growth(d, rank) {
  let band = d.rankSteps[0];
  for (const b of d.rankSteps) if (rank >= b.from) band = b;
  return band.start + band.perRank * (rank - band.startAt);
}

/** New mutations start at (R + 1) // 2. */
export const startRank = R => Math.floor((R + 1) / 2);

/** Essence from (R, stepsDone) to target rank T at 0 steps. Returns per-rank rows. */
export function essencePlan(d, R, stepsDone, T) {
  const rows = [];
  let total = 0;
  for (let r = R; r < T; r++) {
    const step = stepCost(d, r);
    const steps = d.cycleCost.steps - (r === R ? stepsDone : 0);
    const cost = step * steps;
    total += cost;
    rows.push({ rank: r, label: rankLabel(r), cycle: cycleCost(d, r), step, steps, cost, total });
  }
  return { rows, total, rebirths: Math.max(0, T - R) };
}

export function mutationList(d) {
  const nature = Object.fromEntries(d.natures.map(n => [n.key, n.label]));
  const stat = Object.fromEntries(d.statCards.map(c => [c.key, c]));
  return [
    ...d.statCards.map(c => ({ id: c.key, kind: 'stat', label: c.label, group: nature[c.nature], parts: [{ label: c.label, base: c.base, perRank: c.perRank }] })),
    ...d.bondCards.map(c => ({ id: c.key, kind: 'bond', label: c.label, group: nature[c.nature], counts: c.counts, parts: [{ label: c.stat, base: c.perUnit, perRank: c.perRank }] })),
    ...d.signatures.map(s => ({
      id: 'sig_' + s.species, kind: 'signature', label: s.label, group: 'Signatures', species: s.species,
      parts: s.stats.map(k => ({ label: stat[k]?.label ?? k, base: (stat[k]?.base ?? 0) * d.signatureShare, perRank: stat[k]?.perRank ?? 0 })),
    })),
  ];
}

/** Value of each part of a mutation at a rank (per counted pet/element for a Bond). */
export function mutationValue(d, mutation, rank) {
  const gr = growth(d, rank);
  return mutation.parts.map(p => ({ label: p.label, value: p.base * (1 + p.perRank * gr) }));
}

/** Instinct value at pet rank R (needs Legendary, R ≥ 5). */
export function instinctValue(d, instinct, R) {
  if (R < 5) return null;
  if (instinct.effect.type !== 'nature_stat') return null;
  return instinct.effect.size * (1 + (growth(d, R) - growth(d, 5)));
}

export const reshapeCost = (d, R) => Math.ceil(cycleCost(d, R) / d.tools.reshapeDivisor);
export const tradeCost = (d, R1, R2) => Math.ceil(cycleCost(d, Math.max(R1, R2)) * d.tools.tradeShare);

/** Average ranks added by one Boost option (normal draft, and a Rebirth draft with no Bronze). */
export function boostAverages(d) {
  const all = d.boostSizes;
  const avg = list => list.reduce((s, b) => s + b.ranks * b.weight, 0) / list.reduce((s, b) => s + b.weight, 0);
  return { normal: avg(all), rebirth: avg(all.filter(b => b.key !== 'bronze')) };
}

export const fmtNum = n => (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
