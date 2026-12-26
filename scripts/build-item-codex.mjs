#!/usr/bin/env node
// Build data/items-codex-s3.json from IdleArc's public game config.
//   node scripts/build-item-codex.mjs                 (fetches https://idlearc.com/api/config/game)
//   node scripts/build-item-codex.mjs path/to/config.json
// Keeps only what the Item Codex shows: base items, tier ranges, tier names and images,
// and the tier/awakening rules used to compute values.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_URL = 'https://idlearc.com/api/config/game';
const OUT = path.join(ROOT, 'data/items-codex-s3.json');

const arg = process.argv[2];
const cfg = arg
  ? JSON.parse(fs.readFileSync(arg, 'utf8'))
  : await (await fetch(SOURCE_URL, { headers: { Accept: 'application/json' } })).json();

const img = p => (p ? path.basename(p) : null);
const variants = cfg.item_variants?.items ?? {};
const iz = cfg.itemization;

const items = cfg.items.map(it => {
  const v = variants[it.name] ?? {};
  const tierNames = {};
  for (const [t, x] of Object.entries(v.tiers ?? {})) tierNames[t] = { name: x.name, image: img(x.image) };
  const awakenNames = {};
  for (const [a, x] of Object.entries(v.awakens ?? {})) awakenNames[a] = { name: x.name, image: img(x.image) };
  return {
    id: it.id,
    name: it.name,
    image: img(it.image),
    type: it.type,
    category: it.category,
    slot: it.slot,
    twoHanded: !!it.two_handed,
    classes: it.allowed_classes ?? null,
    damageLabel: it.damage_label ?? null,
    implicit: { stat: it.implicit_stat, byTier: it.implicit_by_tier },
    secondary: it.secondary_implicit_stat ? { stat: it.secondary_implicit_stat, byTier: it.secondary_implicit_by_tier } : null,
    inherent: (it.inherent_implicits ?? []).map(x => ({ stat: x.type, value: x.value, text: x.display_name })),
    minMonsterLevel: it.min_monster_level ?? null,
    dropNote: it.drop_note ?? null,
    tierNames,
    awakenNames,
  };
});

const out = {
  _meta: { trust: 'config', note: 'Implicit formula verified against in-game forge values (see tools/item-codex/engine.js).' },
  source: SOURCE_URL,
  configVersion: String(cfg.version).split('+')[0],
  readAt: new Date().toISOString().slice(0, 10),
  tiers: Object.fromEntries(Object.entries(iz.tiers).map(([t, x]) => [t, { name: x.name, maxLevel: x.max_level, affixSlots: x.affix_slots }])),
  awaken: {
    multiplierPerLevel: iz.awaken.multiplier_per_level,
    // Stats that grow by a flat amount per awakened level instead (not modelled yet).
    implicitGrowthPerLevel: iz.awaken.stat_growth_per_level?.implicits ?? {},
    specialGrowth: iz.implicit_growth ?? {},
  },
  items,
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
console.log(`✓ ${items.length} items → ${path.relative(ROOT, OUT)} (config ${out.configVersion})`);
