#!/usr/bin/env node
// Build data/pet-growth-s3.json (Pet Calculator) from IdleArc's public game config.
//   node scripts/build-pet-growth.mjs                 (fetches https://idlearc.com/api/config/game)
//   node scripts/build-pet-growth.mjs path/to/config.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_URL = 'https://idlearc.com/api/config/game';
const arg = process.argv[2];
const cfg = arg ? JSON.parse(fs.readFileSync(arg, 'utf8')) : await (await fetch(SOURCE_URL)).json();
const g = cfg.pet_growth;

const out = {
  _meta: { trust: 'config', note: 'Pet growth rules from the game config pet_growth section.' },
  source: SOURCE_URL,
  configVersion: String(cfg.version).split('+')[0],
  dataVersion: g.data_version,
  readAt: new Date().toISOString().slice(0, 10),
  rarities: g.rarities.map(r => ({ key: r.key, index: r.index })),
  cycleCost: {
    base: g.cycle_cost.base, growth: g.cycle_cost.growth_to_rank_10, switchRank: g.cycle_cost.growth_switch_rank,
    costAtSwitch: g.cycle_cost.cost_at_switch_rank, addedPerRank: g.cycle_cost.added_per_rank_after_rank_10, steps: g.cycle_cost.steps,
  },
  rankSteps: g.rank_steps.map(b => ({ from: b.from, to: b.to, perRank: b.per_rank, start: b.start, startAt: b.start_at })),
  statCards: g.stat_cards.map(c => ({ key: c.key, label: c.label, base: c.base, perRank: c.per_rank, nature: c.nature })),
  bondCards: g.bond_cards.map(c => ({ key: c.key, label: c.label, stat: c.stat_label, perUnit: c.per_unit, perRank: c.per_rank, counts: c.counts, nature: c.nature })),
  natures: g.natures.map(n => ({ key: n.key, label: n.label, instinctStats: n.instinct_stats })),
  signatures: g.signatures.map(s => ({ species: s.species, label: s.label, stats: s.stats })),
  signatureShare: g.signature_rules.share_of_stat_base,
  instincts: g.instincts.map(i => ({ key: i.key, label: i.label, effect: i.effect, condition: i.condition_text })),
  essence: { releaseYield: g.essence.release_yield, refundOfFed: g.essence.refund_of_fed_essence_on_release },
  boostSizes: g.boost_sizes.order.map(k => ({ key: k, label: g.boost_sizes[k].label, ranks: g.boost_sizes[k].ranks, weight: g.boost_sizes[k].weight })),
  boostPityEvery: g.boost_sizes.pity.every_nth_boost_draft,
  mutateChancePct: g.draft.boost.mutate.chance_percent,
  signatureOfferPct: g.signature_rules.offer_chance_percent,
  rerollShardCosts: g.draft.reroll_shard_costs,
  tools: {
    reshapeDivisor: g.tools.reshape.cost_divisor,
    tradeShare: g.tools.trade_places.cost_share_of_higher_cycle,
    swapBackShards: g.tools.swap_back.shard_cost,
  },
  teamCap: 2,
};
fs.writeFileSync(path.join(ROOT, 'data/pet-growth-s3.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`✓ pet growth → data/pet-growth-s3.json (config ${out.configVersion}, pet data v${out.dataVersion})`);
