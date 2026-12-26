// Item Codex math. Source: IdleArc public game config (data/items-codex-s3.json).
// Verified against in-game values from forge tracks (Claws, Rusty Dagger, Wooden Shield,
// T4–T6 and Infernal A20):
//   value = (min + (max − min) × (A × maxLevel + L) / maxLevel) × (1 + 0.12 × A)
// where min/max are the tier's implicit range, L the forge level, A the awakening rank.

export const CLASS_NAMES = { 1: 'Warrior', 2: 'Archer', 3: 'Mage', 4: 'Rogue', 5: 'Druid' };

export const SLOT_LABELS = {
  main_hand: 'Weapon', off_hand: 'Off-hand', head: 'Helmet', chest: 'Chest', hands: 'Gloves',
  feet: 'Boots', belt: 'Belt', amulet: 'Amulet', ring: 'Ring', torch: 'Torch',
};

// [label, unit] for each implicit stat key in the config.
const STATS = {
  melee_physical_damage: ['Physical Damage', ''], greatsword_physical_damage: ['Physical Damage', ''],
  dagger_physical_damage: ['Physical Damage', ''], claw_physical_damage: ['Physical Damage', ''],
  crossbow_physical_damage: ['Physical Damage', ''], stick_physical_damage: ['Physical Damage', ''],
  physical_damage: ['Physical Damage', ''], magic_damage: ['Magic Damage', ''],
  grand_staff_magic_damage: ['Magic Damage', ''], staff_intelligence: ['Intelligence', ''],
  block_chance: ['Block Chance', '%'], boots_block_chance: ['Block Chance', '%'],
  crit_damage: ['Critical Damage', '%'], crit_chance: ['Critical Strike Chance', '%'],
  claw_crit_chance: ['Critical Strike Chance', '%'], glove_crit_chance: ['Critical Strike Chance', '%'],
  helm_crit_chance: ['Critical Strike Chance', '%'], pet_mastery_level: ['Pet Mastery Level', ''],
  defense: ['Defense', ''], flat_damage_reduction: ['Damage Reduction', '%'],
  strength: ['Strength', ''], dexterity: ['Dexterity', ''], intelligence: ['Intelligence', ''],
  strength_dexterity: ['Strength & Dexterity', ''], all_attributes: ['All Attributes', ''],
  all_skills: ['All Skills', ''], helm_all_skills: ['All Skills', ''],
  life_on_hit: ['Life on Hit', ''], vest_life_on_hit: ['Life on Hit', ''], life_on_kill: ['Life on Kill', ''],
  gold_exp_gain: ['Gold & Exp Gain', '%'], attack_pet_damage: ['Attack → Pet Damage', '%'],
  stick_pet_damage: ['Pet Damage', '%'], helm_pet_damage: ['Pet Damage', '%'],
  glove_attack_damage: ['Attack Damage', '%'], boots_double_hit: ['Double Hit Chance', '%'],
};

export function statLabel(key) {
  return STATS[key]?.[0] ?? String(key || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}
export function statUnit(key) {
  return STATS[key]?.[1] ?? '';
}
export function formatStat(key, value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const n = Math.round(value);
  return `+${n.toLocaleString('en-US')}${statUnit(key)}`;
}

/** Raw (unrounded) implicit value. Returns null when the tier has no range. */
export function implicitValue(byTier, tiers, tier, level = 0, awaken = 0) {
  const r = byTier?.[String(tier)];
  const t = tiers?.[String(tier)];
  if (!r || !t) return null;
  const maxLevel = t.maxLevel;
  const steps = awaken * maxLevel + level;
  return (r.min + ((r.max - r.min) * steps) / maxLevel) * (1 + 0.12 * awaken);
}

/** True when awakened values for this stat follow a different rule we have not verified. */
export function awakenUnmodelled(statKey, codex) {
  return statKey in (codex.awaken?.implicitGrowthPerLevel ?? {}) || statKey in (codex.awaken?.specialGrowth ?? {});
}

/** Display name and image for an item at a tier / awakening rank. */
export function variantFor(item, tier, awaken = 0) {
  if (awaken > 0) {
    const keys = Object.keys(item.awakenNames || {}).map(Number).filter(a => a <= awaken).sort((a, b) => b - a);
    if (keys.length) return item.awakenNames[keys[0]];
  }
  return item.tierNames?.[String(tier)] ?? { name: item.name, image: item.image };
}

/** Every name an item goes by, for search. */
export function searchText(item) {
  const names = [item.name, ...Object.values(item.tierNames || {}).map(v => v.name), ...Object.values(item.awakenNames || {}).map(v => v.name)];
  const classes = (item.classes || []).map(c => CLASS_NAMES[c]);
  return [...names, SLOT_LABELS[item.slot], item.type, statLabel(item.implicit.stat), item.secondary ? statLabel(item.secondary.stat) : '', ...classes]
    .join(' ').toLowerCase();
}
