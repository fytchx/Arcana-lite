import { mountPage, entryById, entryUrl } from '../../core/shell.js';
import { h, icon } from '../../core/ui.js';

const { body } = mountPage();

function secHead(ic, title, sub) {
  return [
    h('div', { class: 's3-sec-head' },
      h('div', { class: 's3-sec-ic' }, icon(ic)),
      h('h2', {}, title)),
    sub ? h('p', { class: 's3-sec-sub' }, sub) : null,
  ];
}

function mediaFigure(src, alt, caption, extraClass = '') {
  return h('figure', { class: 's3-media' + (extraClass ? ' ' + extraClass : '') },
    h('img', { src: `images/${src}`, alt, loading: 'lazy' }),
    caption ? h('figcaption', {}, caption) : null);
}

function linkBtn(id, ic, label) {
  const e = entryById(id);
  const href = e && e.status === 'live' ? entryUrl(e) : null;
  if (!href) return null;
  return h('a', { class: 's3-link-btn', href }, icon(ic), label);
}

const packTiers = [
  ['ML 5–19', '3%', 3],
  ['ML 20–49', '8%', 8],
  ['ML 50–149', '20%', 20],
  ['ML 150–299', '55%', 55],
  ['ML 300–349', '85%', 85],
  ['ML 350+', '95%', 95],
];

const classes = [
  {
    name: 'Rogue', tag: 'Flexible start', ic: 'classes/class-rogue', color: 'var(--c-rogue)',
    desc: 'Smooth all-rounder with extra hits, Shadow Echo chains, and Thief farming bonuses. Easy to pivot later without rebuilding everything.',
  },
  {
    name: 'Mage', tag: 'Pack clear', ic: 'classes/class-mage', color: 'var(--c-mage)',
    desc: 'Shines once fights turn into groups. Magic Blast, Wildfire, and Chain Reaction reward clearing whole packs at once.',
  },
  {
    name: 'Warrior', tag: 'Two lanes', ic: 'classes/class-warrior', color: 'var(--c-warrior)',
    desc: 'Pure Attack Damage for big pack blows, or Block + Retaliation. Retaliation still triggers on dodges and hits 50% harder on blocks.',
  },
  {
    name: 'Archer', tag: 'Pet & utility', ic: 'classes/class-archer', color: 'var(--c-archer)',
    desc: 'Combines traps and bleeds with strong Pet Damage and Harmony flexibility when you invest in your team.',
  },
  {
    name: 'Druid', tag: 'Pet synergy', ic: 'classes/class-druid', color: 'var(--c-druid)',
    desc: 'Built for players who want their pet lineup doing serious work alongside player scaling and Harmony setups.',
  },
];

const habits = [
  ['Pick a direction, let RNG decide', 'Stay light on early commitments. A single lucky drop—or a cracked pet mutation—can steer your whole season.'],
  ['Don’t upgrade just because you can', 'Be cautious, not impulsive. Spending scarce resources on small temp bumps will bite you later.'],
  ['Keep pushing Monster Levels', 'Stay in your highest biome while one-shotting. Only drop back for materials when kills slow down.'],
  ['Plan for survival by ML 70', 'Monsters suddenly hit like a truck. A short revive timer still steals uptime—every second matters.'],
];

const traps = [
  ['Upgrading just because you can', 'Impulsive spending, salvaging, reforging, or releasing pets is the #1 way to slow your season down. Hold pieces that could synergize later.'],
  ['Salvaging 1x1 runes', 'Never salvage 1x1s. Hold off-build ones to reforge in sets of 3, and save on-build ones with bad secondaries for 25 runic core rerolls later.'],
  ['The weakest-rune Awakening gate', 'If one rune in a runeword is still level 24 while the rest are 25+, your Awakening level doesn’t apply to the whole runeword.'],
  ['Spending Elemental Shards early', 'Conflux shards are permanent (no refunds). Wait until you’re committed to a pet type before dumping them.'],
  ['Ignoring survival past ML 70', 'Everything feels fine until a couple hits suddenly drop you. Build sustain before it stalls your XP/hr.'],
  ['Using Bulwark without knowing', 'Bulwark stance gives Retaliation ×1.25 and +2% Area Damage, but it turns your Dodge completely off.'],
  ['Spreading Pet Essence thin', 'Set a Priority pet. Feeding all 4 slots evenly delays every Rebirth.'],
  ['Doubling up on pet mutations or Instincts', 'A mutation counts from at most 2 pets and an Instinct once per team. Extra copies do nothing.'],
  ['Releasing a high-Quality hatch', 'Use Trade places to move your growth onto it instead.'],
  ['Running Barren Oath while chasing pity', 'It cuts egg drops by 20% right when you need eggs most.'],
];

const caps = [
  ['Area Damage', '100%'],
  ['Focus Damage', '100%'],
  ['Boss Damage', '100%'],
  ['Attack → Pet', '75%'],
  ['Dodge', '90% (95% Archer, Druid)'],
  ['DR Soft Cap', '95% (max 99%)'],
  ['Crit > 100%', '+1% Crit Dmg'],
  ['Double Dmg > 100%', 'Triple+'],
];

// ---------- Shared bits for data tables ----------
function dataTable(caption, headers, rows, note) {
  return h('div', { class: 's3-table-wrap' },
    h('table', { class: 's3-table' },
      caption ? h('caption', {}, caption) : null,
      h('thead', {}, h('tr', {}, ...headers.map(x => h('th', { scope: 'col' }, x)))),
      h('tbody', {}, ...rows.map(r => h('tr', {}, ...r.map((cell, i) => i === 0 ? h('th', { scope: 'row' }, cell) : h('td', {}, cell)))))),
    note ? h('p', { class: 's3-table-note' }, note) : null);
}
function fold(summary, ...content) {
  return h('details', { class: 's3-fold' }, h('summary', {}, summary), h('div', { class: 's3-fold-body' }, ...content));
}
const tag = (text, kind) => h('span', { class: 's3-src s3-src-' + kind }, text);

// ---------- Gear data (game config 2026-12-24-004 + live forge checks) ----------
const tierRows = [
  ['T1 Normal', '+4', '0', '0%', '0%'],
  ['T2 Uncommon', '+9', '1', '0%', '7.5%'],
  ['T3 Rare', '+14', '2', '5%', '27.5%'],
  ['T4 Epic', '+19', '3', '10%', '37.5%'],
  ['T5 Legendary', '+24', '4', '15%', '57.5%'],
  ['T6 Infernal', '+30', '5', '25%', '85%'],
];
const tierUpRows = [['T1 → T2', '0%'], ['T2 → T3', '10%'], ['T3 → T4', '20%'], ['T4 → T5', '35%'], ['T5 → T6', '50%']];
const awakenRows = [
  ['A1', '4', '11,437'],
  ['A10', '49', '51,672'],
  ['A20', '450', '209,056'],
  ['A30', '4,188', '845,770'],
];

// ---------- Pet data (Pet Codex + game config pet_growth) ----------
const hatchRows = [
  ['Common', '60%', '—', '2–3'],
  ['Uncommon', '22%', '—', '3–5'],
  ['Rare', '12%', '—', '5–7'],
  ['Epic', '5%', 'Within 30 eggs', '7–10'],
  ['Legendary', '1%', 'Within 100 eggs', '10–15'],
];
const essenceRows = [
  ['Common', '10', '50', '50'],
  ['Uncommon', '15', '75', '125'],
  ['Rare', '23', '115', '240'],
  ['Epic', '34', '170', '410'],
  ['Legendary 0★', '51', '255', '665'],
  ['Legendary 1★', '76', '380', '1,045'],
  ['Legendary 2★', '114', '570', '1,615'],
  ['Legendary 3★', '171', '855', '2,470'],
  ['Legendary 4★', '257', '1,285', '3,755'],
  ['Legendary 5★', '385', '1,925', '5,680'],
];
const natureRows = [
  ['Fierce', 'Attack Damage 5%, Crit Damage 5%', 'Kin Fury, Rainbow Fury'],
  ['Feral', 'Pet Damage 6%, Extra Hit 2.5%', 'Kin Fang, Rainbow Fang'],
  ['Thorny', 'Retaliation 5%, Block 1%', 'Kin Thorns, Rainbow Thorns'],
  ['Keen', 'Crit Chance 2.5%, Double Damage 2.5%, Dodge 1%', '—'],
  ['Hardy', 'Max Life 4%, Defense 2%', 'Kin Heart, Rainbow Heart'],
  ['Lucky', 'Gold 4%, Experience 4%, Item Drops 2%', '—'],
];
const instinctRows = [
  ['Lone Wolf', 'No other team pet shares its element', '+8%', '+16%', '+48%'],
  ['One Blood', 'All 4 team pets share one element', '+10%', '+20%', '+60%'],
  ['Rainbow Pact', '4 different elements on the team', '+8%', '+16%', '+48%'],
  ['Purebred', 'Holds no Bond mutation', '+7%', '+14%', '+42%'],
  ['Elder', 'Strictly the highest rank on the team', '+10%', '+20%', '+60%'],
  ['Runt’s Luck', 'Strictly the lowest rank on the team', '+10%', '+20%', '+60%'],
  ['Twin Soul', 'Holds its Signature', '×2 Signature', '', ''],
  ['Specialist', '4 of its 5 mutations are its Nature’s', '×1.2 all', '', ''],
];
const oneBloodRows = [
  ['Poison', '5', 'Grzybek, Mr. Frog, Hebi, Octopusia, Lemonic', 'Yes'],
  ['Fire', '4', 'Dragon, Kurcze, Diablo, Tuptus', 'Yes'],
  ['Air', '4', 'Crow, Piglet, Batella, Wasp', 'Yes'],
  ['Water', '4', 'Mammoth, Seal, Zolwik, Ameba', 'Yes'],
  ['Earth', '3', 'Patataj, Bear, Mole', 'No'],
  ['Mystery', '3', 'Uniwhale, Llamuck, Bee', 'No'],
  ['Nature', '3', 'Bober, Zbakus, Krowka', 'No'],
  ['Physical', '3', 'Byczku, Dillo, Janus', 'No'],
];
const codexRows = [
  ['Crow', 'Air', 'Omen', 'Crit Damage + Experience'],
  ['Piglet', 'Air', 'Truffle Nose', 'Item Drops + Experience'],
  ['Batella', 'Air', 'Echo', 'Crit Chance + Dodge'],
  ['Wasp', 'Air', 'Sting', 'Attack Damage + Crit Chance'],
  ['Patataj', 'Earth', 'Gallop', 'Attack Damage + Extra Hit'],
  ['Bear', 'Earth', 'Maul', 'Attack Damage + Max Life'],
  ['Mole', 'Earth', 'Burrow', 'Gold + Item Drops'],
  ['Dragon', 'Fire', 'Inferno', 'Attack Damage + Crit Damage'],
  ['Kurcze', 'Fire', 'Ember', 'Attack Damage + Experience'],
  ['Diablo', 'Fire', 'Hellfire', 'Crit Damage + Double Damage'],
  ['Tuptus', 'Fire', 'Stomp', 'Retaliation + Crit Damage'],
  ['Uniwhale', 'Mystery', 'Deep Song', 'Pet Damage + Experience'],
  ['Llamuck', 'Mystery', 'Spit Take', 'Pet Damage + Extra Hit'],
  ['Bee', 'Mystery', 'Drill', 'Double Damage + Experience'],
  ['Bober', 'Nature', 'Dam', 'Defense + Max Life'],
  ['Zbakus', 'Nature', 'Overgrowth', 'Max Life + Experience'],
  ['Krowka', 'Nature', 'Cream', 'Gold + Max Life'],
  ['Byczku', 'Physical', 'Stampede', 'Attack Damage + Retaliation'],
  ['Dillo', 'Physical', 'Roll Up', 'Defense + Retaliation'],
  ['Janus', 'Physical', 'Two Faces', 'Attack Damage + Defense'],
  ['Grzybek', 'Poison', 'Spores', 'Retaliation + Pet Damage'],
  ['Mr. Frog', 'Poison', 'Toxic Leap', 'Pet Damage + Crit Damage'],
  ['Hebi', 'Poison', 'Venom', 'Attack Damage + Pet Damage'],
  ['Octopusia', 'Poison', 'Ink Cloud', 'Dodge + Pet Damage'],
  ['Lemonic', 'Poison', 'Zest', 'Gold + Crit Chance'],
  ['Mammoth', 'Water', 'Glacier', 'Max Life + Retaliation'],
  ['Seal', 'Water', 'Tidal', 'Pet Damage + Max Life'],
  ['Zolwik', 'Water', 'Crystal Shell', 'Block + Max Life'],
  ['Ameba', 'Water', 'Split', 'Extra Hit + Double Damage'],
];
const starNodeRows = [
  ['Pet Damage %', '0.77%', '1.17%', '1.71%', '2.68%'],
  ['Attack Damage %', '0.20%', '0.236%', '0.455%', '1.40%'],
];

const wrap = h('div', { class: 's3-wrap' },

  h('figure', { class: 's3-hero-banner' },
    h('img', { src: 'images/hero-banner.webp', alt: 'Season 3 arcane combat arena illustration' })),

  h('section', { class: 's3-intro-card' },
    h('div', { class: 's3-intro-top' },
      h('div', { class: 's3-kicker' }, icon('features/feature-season'), 'Living Season 3 Guide'),
      h('span', { class: 's3-updated' }, 'Updated Dec 26, 2026 · v6')),
    h('p', {},
      'Everything we know about Season 3 in one place: how to start, how gear and pets really scale, and the traps that slow a season down. Built for newer players first, with the numbers underneath for everyone else.'),
    h('p', { class: 's3-legend' },
      tag('Game data', 'config'), ' read from the game’s own config · ',
      tag('Live', 'live'), ' checked in game · ',
      tag('Pending', 'pending'), ' not confirmed yet')),

  h('nav', { class: 's3-jump', 'aria-label': 'Guide sections' },
    h('a', { href: '#basics' }, icon('ui/check'), '4 habits'),
    h('a', { href: '#classes' }, icon('ui/sword'), 'Build direction'),
    h('a', { href: '#packs' }, icon('ui/layers'), 'ML & packs'),
    h('a', { href: '#survival' }, icon('ui/shield'), 'Survival'),
    h('a', { href: '#damage' }, icon('stats/stat-attack'), 'Damage & caps'),
    h('a', { href: '#gear' }, icon('features/feature-upgrade'), 'Gear & awakening'),
    h('a', { href: '#pets' }, icon('ui/paw'), 'Pets'),
    h('a', { href: '#starmap' }, icon('ui/spark'), 'Star Map'),
    h('a', { href: '#runes' }, icon('features/feature-rune-forge'), 'Runes'),
    h('a', { href: '#routine' }, icon('ui/clock'), 'Daily rhythm'),
    h('a', { href: '#traps' }, icon('ui/warning'), 'Traps'),
    h('a', { href: '#pending' }, icon('ui/help'), 'Still open')),

  // 0. Habits
  h('section', { class: 's3-sec', id: 'basics' },
    ...secHead('ui/check', 'The 4 habits that carry a season',
      'If you remember nothing else from this guide, stick to these four.'),
    h('div', { class: 's3-habits' },
      ...habits.map(([title, text], i) =>
        h('div', { class: 's3-habit' },
          h('div', { class: 's3-habit-num' }, String(i + 1)),
          h('div', {}, h('strong', {}, title), h('span', {}, text)))))),

  // 1. Build direction
  h('section', { class: 's3-sec', id: 'classes' },
    ...secHead('ui/sword', '1. Pick a direction, then let RNG decide',
      'Pets, the Star Map and the bigger skill trees make Season 3 builds almost endless. Stay flexible early: a Sage Diadem, Berserker Grips, a great pet mutation or a Mythic drop bonus can steer your whole run.'),
    h('div', { class: 's3-card' },
      h('p', {},
        h('strong', {}, 'The ACS power spike: '),
        'once ', h('strong', {}, 'All Class Skills (ACS)'), ' starts coming from your ',
        h('strong', {}, 'torch'), ', ', h('strong', {}, 'Sage Diadem'), ' and ',
        h('strong', {}, 'Gold pet affixes'),
        ', progress takes off. Think twice before salvaging, reforging or releasing anything that might fit later.')),
    h('div', { class: 's3-classes' },
      ...classes.map(c =>
        h('div', { class: 's3-class-card', style: `--cls:${c.color}` },
          h('div', { class: 's3-class-top' },
            h('div', { class: 's3-class-ic' }, icon(c.ic)),
            h('strong', {}, c.name),
            h('span', { class: 's3-class-tag' }, c.tag)),
          h('p', {}, c.desc)))),
    h('div', { class: 's3-links' },
      linkBtn('build-planner', 'features/feature-build-studio', 'Plan and share a build'))),

  // 2. ML & packs
  h('section', { class: 's3-sec', id: 'packs' },
    ...secHead('ui/layers', '2. Monster Levels and pack fights',
      'From ML 5, monsters group up: up to five at once, each hitting at full strength and paying full rewards.'),
    mediaFigure('combat-loop.webp', 'Season 3 combat arena loop showing pack fights',
      'Fast clears and zero deaths keep the ML loop moving.', 'is-arena'),
    h('div', { class: 's3-card' },
      h('p', {},
        h('strong', {}, 'The one-shot loop: '),
        'stay in your highest biome while you one-shot its strongest monster (', h('strong', {}, '+10% ML XP'),
        '), or even only its weakest (', h('strong', {}, '−10% ML XP'),
        '). Go back only when materials unlock a real upgrade, then return to pushing.'),
      h('p', {},
        h('strong', {}, 'Targeting: '),
        'tap a monster to focus it, or set ', h('strong', {}, 'Settings → Combat → Attack first'), ' and ',
        h('strong', {}, 'Finish the monster'),
        '. Focus Damage boosts hits on your target (not Retaliation). Area Damage copies part of each hit, Retaliation included, to the rest of the pack. Both cap at ',
        h('strong', {}, '100%'), '.')),
    h('div', { class: 's3-pack-strip', 'aria-label': 'Base pack chance by Monster Level' },
      ...packTiers.map(([ml, pct, val]) =>
        h('div', { class: 's3-pack-cell' },
          h('span', { class: 'ml' }, ml),
          h('span', { class: 'pct' }, pct),
          h('div', { class: 's3-pack-bar' }, h('i', { style: `width:${val}%` })))))),

  // 3. Survival
  h('section', { class: 's3-sec', id: 'survival' },
    ...secHead('ui/shield', '3. Don’t get caught out around ML 70',
      'Survival is easy to ignore early, until monsters suddenly hit like a truck.'),
    h('div', { class: 's3-survival' },
      h('p', {},
        'Dying costs a short revive timer and a kill at your top ML, ', h('strong', {}, 'so every second matters.'),
        ' Every class has a ', h('strong', {}, 'life on hit or life on kill'),
        ' skill. Pair it with a few gear rolls and Talismans so your one-shot holds.'),
      h('div', { class: 's3-slot-grid' },
        h('div', { class: 's3-slot-item' },
          h('strong', {}, icon('equipment/equipment-torch'), 'Torch'),
          h('span', {}, 'Damage Reduction, Dodge and Healing Bonus (boosts all life on hit and kill, including the base 5 per kill).')),
        h('div', { class: 's3-slot-item' },
          h('strong', {}, icon('equipment/equipment-ring'), 'Rings & Amulet'),
          h('span', {}, 'Life on hit or life on kill to stay topped up in packs.')),
        h('div', { class: 's3-slot-item' },
          h('strong', {}, icon('equipment/equipment-chest'), 'Helm, Chest, Gloves & Boots'),
          h('span', {}, 'Dodge and Damage Reduction. Skip Defense unless you play Retaliation.')),
        h('div', { class: 's3-slot-item' },
          h('strong', {}, icon('ui/spark'), 'Special items & Talismans'),
          h('span', {}, h('strong', {}, 'Wardplate'), ' and ', h('strong', {}, 'Bloodweave Vest'), ' carry DR and Healing as base stats. ', h('strong', {}, 'Talisman of Iron'), ' (up to +12% DR) and ', h('strong', {}, 'Recovery'), ' help a lot.'))),
      h('p', {},
        h('strong', {}, 'Blocking: '),
        'a blocked hit deals half damage to you, and Retaliation hits 50% harder on it. Shield block grows with forging and awakening (see Gear). ',
        h('strong', {}, 'Daggers'), ' cut life on hit by up to 25% and Pet Damage by 15–25%, depending on tier. ', tag('Game data', 'config')),
      h('p', {},
        h('strong', {}, 'Same rule for drop bonuses and pets: '),
        'skip Defense unless you play Retaliation, and spend pet slots on your build rather than defense.'))),

  // 4. Damage & caps
  h('section', { class: 's3-sec', id: 'damage' },
    ...secHead('stats/stat-attack', '4. How damage stacks, and the caps',
      'Know the Attack Damage order, the Pet and Retaliation rules, and where stats stop counting.'),
    h('div', { class: 's3-flow' },
      h('div', { class: 's3-step' }, h('div', { class: 's3-step-tag' }, 'Step 1'), h('strong', {}, 'Base flat'), h('small', {}, 'Weapon damage, flat jewelry stats and Star Map flat.')),
      h('div', { class: 's3-step' }, h('div', { class: 's3-step-tag' }, 'Step 2'), h('strong', {}, 'Additive sum'), h('small', {}, 'Affixes, class skills, item STR/INT and Talisman attack %, added together.')),
      h('div', { class: 's3-step is-mult' }, h('div', { class: 's3-step-tag' }, 'Step 3 · Big'), h('strong', {}, 'Multipliers'), h('small', {}, 'Pets, drops, runes, non-item STR/INT, guild, gear sets, gems, trinkets, boosts, stance and Star Map.')),
      h('div', { class: 's3-step' }, h('div', { class: 's3-step-tag' }, 'Step 4'), h('strong', {}, 'Added flat'), h('small', {}, 'Rune flat and Guild flat, added on top.'))),
    h('div', { class: 's3-mini-grid' },
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('features/feature-pet-lab'), h('strong', {}, 'Pet Damage multiplies')),
        h('p', {}, 'Each Pet Damage source multiplies the others: affixes, Dexterity (+0.1% per point), Intelligence (+0.05% per point), Guild, Gear Sets, Trinkets and Time Boost. Guild flat adds to the base.')),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('stats/stat-retaliation'), h('strong', {}, 'Retaliation likes Block and Dodge')),
        h('p', {}, 'Scales from Defense × level ratio × Reflecting gear. It still fires when you dodge, hits 50% harder on blocks, and spreads through packs with Area Damage.'))),
    h('div', { class: 's3-card' },
      h('p', {},
        h('strong', {}, 'Stances: '),
        h('strong', {}, 'Aggressive'), ' (+25% Attack) · ',
        h('strong', {}, 'Beastmaster'), ' (+25% Pet) · ',
        h('strong', {}, 'Harmony'), ' (default; scales with your highest ML, best when Attack and Pet are balanced) · ',
        h('strong', {}, 'Bulwark'), ' (Retaliation ×1.25, +2% Area Damage, ', h('strong', {}, 'Dodge turned off'), ').')),
    h('div', { class: 's3-math-grid' },
      h('div', { class: 's3-math-box' }, h('div', { class: 's3-math-val' }, '30% – 70%'), h('strong', {}, 'Harmony crossover'), h('small', {}, 'Pet under 30% of DPS: pure Attack wins. Over 70%: pure Pet wins. In between: Harmony (70% to both) wins.')),
      h('div', { class: 's3-math-box' }, h('div', { class: 's3-math-val' }, '+8.7%'), h('strong', {}, 'Bargain vs. Steady'), h('small', {}, 'A +25% Bargain crossing over +15% Steady is 1.25 ÷ 1.15 − 1 = +8.7% real gain, not +10%.')),
      h('div', { class: 's3-math-box' }, h('div', { class: 's3-math-val' }, '1 → 2 → 3'), h('strong', {}, 'Ruby respec cliffs'), h('small', {}, 'Respecs cost 1 Ruby per point before ML 50, 2 at ML 50–99 and 3 from ML 100.'))),
    h('div', { class: 's3-card' },
      h('p', { style: 'margin-bottom:8px' }, h('strong', {}, 'Caps and overflow rules '), tag('Game data', 'config')),
      h('div', { class: 's3-caps-row' },
        ...caps.map(([name, val]) => h('span', { class: 's3-cap-chip' }, `${name}: `, h('strong', {}, val)))))),

  // 5. Gear, forge & awakening
  h('section', { class: 's3-sec', id: 'gear' },
    ...secHead('features/feature-upgrade', '5. Gear: forging, tiers and awakening',
      'Each slot has a forge track. Its tier and level set your item’s base stats, so this is where most long-term power comes from.'),
    h('div', { class: 's3-card' },
      h('p', {},
        h('strong', {}, 'How a level-up works: '),
        'each attempt costs fragments, monster materials and gold. Each tier starts at a flat fail chance (none on Normal and Uncommon). From a set level it climbs 2.5% per level, a bit faster near the top, up to 85%. ',
        h('strong', {}, 'A failed attempt refunds 30% of the materials'), ' and fills your pity bar, so the next try is more likely, and a full bar guarantees success. ',
        tag('Game data', 'config')),
      h('p', {},
        h('strong', {}, 'Tier-ups'), ' (Rare → Epic and so on) add an affix slot and bigger base stats, with their own fail chance.')),
    dataTable('Forge tiers', ['Tier', 'Max level', 'Affix slots', 'Fail at +0', 'Fail on last level'], tierRows),
    dataTable('Tier-up fail chance', ['Tier-up', 'Fail chance'], tierUpRows),
    h('div', { class: 's3-mini-grid' },
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('ui/spark'), h('strong', {}, 'Awakening')),
        h('ul', {},
          h('li', {}, 'After Infernal +30, items awaken: A1, A2 and up, each with levels +0 to +30.'),
          h('li', {}, 'Each rank multiplies base stats by another ', h('strong', {}, '+12%'), ' and keeps the base range climbing. The config sets no awakening cap.'),
          h('li', {}, 'The rank-up never fails. It costs Eternal Sigils, Primeval Cores and boss trophies.'),
          h('li', {}, 'Awakened levels fail like Infernal: 25% early, rising to 85% at the top.'))),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('equipment/equipment-offhand'), h('strong', {}, 'What that means for block')),
        h('ul', {},
          h('li', {}, 'A Wooden Shield’s base block: 5–7% Normal, 15–19% Epic, 23–26% Infernal.'),
          h('li', {}, 'A Warrior shield at A20 +18 read ', h('strong', {}, '288% block'), ' in game. ', tag('Live', 'live')),
          h('li', {}, 'Block has no cap in the config; only the Deflection skill’s block bonus caps at 25%.')))),
    h('div', { class: 's3-card' },
      h('p', {},
        h('strong', {}, 'Awakening costs ramp hard: '),
        'Infernal Fragments for +0 grow ×1.5 per rank to A4, then ×1.25 per rank. Each level costs more fragments than +0 (+L costs L+1 times as many). Monster materials per rank double about every 5 ranks, shifting to higher-tier monsters. Gold per level grows ×2.5 per rank to A4, then ×1.22. ', tag('Game data', 'config'))),
    dataTable('Awakening cost checkpoints', ['Rank', 'Infernal Fragments at +0', 'Monster materials, whole rank'], awakenRows,
      'Material tables stop at A30, so costs past A30 are not known yet.'),
    h('div', { class: 's3-links' },
      linkBtn('upgrade-calculator', 'features/feature-upgrade', 'Item Upgrade Calculator'),
      linkBtn('item-codex', 'ui/book', 'Item Codex'))),

  // 6. Pets
  h('section', { class: 's3-sec', id: 'pets' },
    ...secHead('ui/paw', '6. Pets: hatching, growth and teams',
      'Season 3 replaced duplicate merging with Pet Evolutions. You release spare pets for Essence and feed one carry at a time.'),
    mediaFigure('pet-team.webp', 'Legendary Season 3 pet team: Crow, Dragon, Mr. Frog and Krowka',
      'A mid-season Legendary lineup. Look for Quality, a useful Nature and steady Rebirths.'),
    h('div', { class: 's3-mini-grid' },
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('features/feature-pet-lab'), h('strong', {}, 'The basics')),
        h('ul', {},
          h('li', {}, h('strong', {}, '4 team slots.'), ' Set one pet as ', h('strong', {}, 'Priority'), ' so Essence goes to it first.'),
          h('li', {}, 'Each growth step offers ', h('strong', {}, '1 of 3'), ' Evolutions: a new mutation or a rank-up. Every 5th step is a ', h('strong', {}, 'Rebirth'), ' (+1 rarity, or +1 Star on a Legendary).'),
          h('li', {}, 'Releasing a fed pet returns ', h('strong', {}, '95%'), ' of its Essence, so pivots are cheap.'),
          h('li', {}, h('strong', {}, 'Quality'), ' (+10% or +20%) is permanent and boosts everything the pet gives. ', h('strong', {}, 'Trade places'), ' moves your growth onto a better copy.'))),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('ui/sliders'), h('strong', {}, 'Natures and Mastery')),
        h('ul', {},
          h('li', {}, 'A pet finds mutations from its ', h('strong', {}, 'Nature'), ' twice as often. Nature is rolled, not tied to species.'),
          h('li', {}, 'Team affixes belong to the 4 slots, not the pets, and cost Pet Shards. Gold affixes (ACS, Extra Kill) start at 600 Shards.'),
          h('li', {}, h('strong', {}, 'Pet Mastery'), ' adds damage to your active pet, and each level gives 1 Favourite point (+1%) to steer hatches.'),
          h('li', {}, 'One free Auto-release rule keeps Legendaries and pity hatches.')))),
    dataTable('Hatching odds', ['Rarity', 'Chance', 'Pity', 'Base damage'], hatchRows,
      'Season 2 pity (20 Epic / 60 Legendary) no longer applies. Skip the Barren Oath crossing (−20% Eggs) while chasing pity; Brood Call (+17% Eggs) helps egg runs.'),
    dataTable('Essence to grow a pet', ['Rank', 'Per step', 'For the rank', 'Total from Common'], essenceRows,
      'Each rank is 5 equal steps. A higher-rarity hatch skips the earlier rows. Releasing gives 6 / 9 / 16 / 35 / 100 Essence for a fresh Common to Legendary. Common to Legendary 1★ is confirmed live; higher rows follow the config rule.'),
    h('div', { class: 's3-card' },
      h('p', {},
        h('strong', {}, 'Mutations: '),
        'every pet has 5 mutation slots, one of them its own ', h('strong', {}, 'Signature'),
        ' (two stats, only that species can find it). ', h('strong', {}, 'Bond'), ' mutations scale with the team: ',
        h('strong', {}, 'Kin'), ' counts each team pet sharing this pet’s element; ', h('strong', {}, 'Rainbow'), ' counts each different element.'),
      h('p', {},
        h('strong', {}, 'Ranks: '), 'each rank adds a share of the mutation’s rank 1 value, a full share up to rank 10 and half a share after. Attack Damage is 5% at rank 1, 50% at rank 10 and 75% at rank 20. A Signature’s two stats each start at 70% of the normal value. A new mutation starts at about half the pet’s rank. ', tag('Live', 'live')),
      h('p', {},
        h('strong', {}, 'Multipliers on top: '), 'Quality (×1.1 or ×1.2), Specialist (×1.2 on every mutation) and Twin Soul (×2 on the Signature). Bonds multiply by the pets or elements they count.')),
    dataTable('Natures and their rank 1 mutations', ['Nature', 'Standard', 'Bond'], natureRows),
    h('div', { class: 's3-card' },
      h('p', {},
        h('strong', {}, 'Instincts (Legendary only): '),
        'at Legendary a pet picks 1 of 3 Instincts. Each works only while its condition holds, and ',
        h('strong', {}, 'each Instinct counts once per team'), '. The Nature-stat ones double with the first Star and keep growing. ', tag('Game data', 'config'))),
    dataTable('Instincts', ['Instinct', 'Condition', '0★', '1★', '5★'], instinctRows),
    h('div', { class: 's3-card' },
      h('p', {},
        h('strong', {}, 'Team caps: '),
        'each mutation counts from at most ', h('strong', {}, '2 pets'), ', and each Instinct once. With 4 Signatures, that leaves 16 slots, enough for 8 different mutations held twice each. Spread 4 different Instincts: for example ',
        h('strong', {}, 'Twin Soul'), ' on your best Signature carry, ', h('strong', {}, 'Elder'), ' on your Priority pet, ',
        h('strong', {}, 'Runt’s Luck'), ' on the newest pet, and ', h('strong', {}, 'Rainbow Pact, One Blood or Specialist'), ' on the fourth.'),
      h('p', {},
        h('strong', {}, 'One Blood or Rainbow? '),
        'Mixed teams usually hit 4 elements, which unlocks Rainbow Pact, Lone Wolf on every pet and full Rainbow bonds. A single-element team unlocks One Blood and full Kin bonds; only Poison, Fire, Air and Water have 4 different species.')),
    dataTable('Elements with 4 different species', ['Element', 'Species', 'Pets', 'One Blood?'], oneBloodRows),
    h('div', { class: 's3-card' },
      h('p', {}, h('strong', {}, 'Shortlists by build:')),
      h('ul', { class: 's3-list' },
        h('li', {}, h('strong', {}, 'Attack and Crit: '), 'Dragon, Diablo, Wasp, Patataj, Ameba; Crow while leveling.'),
        h('li', {}, h('strong', {}, 'Pet Damage: '), 'Mr. Frog, Hebi, Llamuck, Seal, Uniwhale. A Poison team can stack 3–4 Pet Damage Signatures.'),
        h('li', {}, h('strong', {}, 'Retaliation: '), 'Tuptus, Byczku, Dillo, Grzybek, Mammoth.'),
        h('li', {}, h('strong', {}, 'Farming swaps: '), 'Piglet, Mole, Lemonic, Krowka, Bee.'))),
    fold('All 29 pets and their Signatures',
      dataTable(null, ['Pet', 'Element', 'Signature', 'Stats'], codexRows)),
    h('div', { class: 's3-links' },
      linkBtn('pet-planner', 'ui/calculator', 'Pet Calculator'),
      linkBtn('build-planner', 'features/feature-build-studio', 'Build Planner'))),

  // 7. Star Map & Conflux
  h('section', { class: 's3-sec', id: 'starmap' },
    ...secHead('ui/spark', '7. Star Map & Elemental Conflux',
      'Two systems where a little patience saves a lot of regret.'),
    mediaFigure('star-map-art.webp', 'Stylized Star Map beacon lighting nearby stars',
      'Treat each Beacon as an anchor and surround it with the stars you want most.'),
    h('div', { class: 's3-mini-grid' },
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('ui/spark'), h('strong', {}, 'Beacons and crossings')),
        h('p', {}, 'One point per level, in 25-point chapters. Each chapter has 3 Beacons that double their lit neighbours; Beacons can’t touch, so no double-doubling. Crossings come in Might, Bargain, Hunt and Fortune.')),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('ui/warning'), h('strong', {}, 'Elemental Conflux (no refunds)')),
        h('p', {}, 'Open 60 minutes a day (resets midnight UTC). Elemental Shards drop from ML 30. Spent shards never come back, so wait until you’ve settled on a pet type.'))),
    dataTable('Star Map pet vs. attack stars', ['Star', 'Ch. 1', 'Ch. 20', 'Ch. 40', 'Ch. 80'], starNodeRows,
      'Pet Damage stars are about 3.8× bigger than Attack stars at chapter 1 and still about 1.9× at chapter 80. Check your real Pet share of DPS before choosing; big gear upgrades can swing it.')),

  // 8. Runes
  h('section', { class: 's3-sec', id: 'runes' },
    ...secHead('features/feature-rune-forge', '8. Runes: read this twice',
      'Rune mistakes are the hardest to undo.'),
    h('div', { class: 's3-card' },
      h('ul', { class: 's3-list' },
        h('li', {}, 'Early on, fit the best runewords for whatever drops. ', h('strong', {}, '1×3, 3×1 and 2×2'), ' runes are fine early, then auto-salvage them for dust ', h('em', {}, '(premium)'), '.'),
        h('li', {}, h('strong', {}, 'Never salvage 1×1 runes.'), ' Hold off-build ones until you have 3, then reforge for the type you need.'),
        h('li', {}, 'Don’t reforge an on-build 1×1 for a bad secondary. Later, when Runic Cores are common, reroll it for ', h('strong', {}, '25 cores'), '.'),
        h('li', {}, h('strong', {}, 'Awakening gate:'), ' your weakest rune caps the runeword. One rune left at level 24 turns Awakening off for the whole runeword.')))),

  // 9. Routine
  h('section', { class: 's3-sec', id: 'routine' },
    ...secHead('ui/clock', '9. Daily rhythm, Guild Hall & presets',
      'Hit the high-value check-ins and let the idle loop do the rest.'),
    h('div', { class: 's3-routine' },
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('currencies/currency-dungeon-key')),
        h('div', {},
          h('strong', {}, '8-hour Den dungeons', h('em', { class: 'freq' }, 'Daily')),
          h('span', {}, 'A popular pattern: an 8h Pet Den, reset the cooldown with Arcstone, a second 8h Den, then a few 30m or a 2h run before reset. Watch your Arcstone.'))),
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('ui/users')),
        h('div', {},
          h('strong', {}, 'Guild Hall rooms', h('em', { class: 'freq' }, 'Always on')),
          h('span', {}, 'Very important. Park in 2 rooms for passive bonuses; which rooms exist depends on what your guild has built. The Hatchery helps pets and eggs.'))),
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('stats/stat-boss-damage')),
        h('div', {},
          h('strong', {}, 'Presets for Boss, Tower & Dungeons', h('em', { class: 'freq' }, 'Every 3h boss')),
          h('span', {}, 'Auto-switching presets (premium) run a pure-damage setup for Solo Boss (+1 Arcstone every 3h), Tower and Dungeons instead of your farming gear.'))),
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('ui/check')),
        h('div', {},
          h('strong', {}, 'Guild Boss, Raids & missions', h('em', { class: 'freq' }, 'Daily')),
          h('span', {}, 'Clear the daily Guild Boss, 2 Rift Raids and daily missions (more slots open at ML 50 and 100).'))))),

  // 10. Traps
  h('section', { class: 's3-sec', id: 'traps' },
    ...secHead('ui/warning', '10. Common traps',
      'Small mistakes that cost time or scarce currency if nobody warns you.'),
    h('div', { class: 's3-traps' },
      ...traps.map(([title, desc]) =>
        h('div', { class: 's3-trap' },
          h('strong', {}, icon('ui/warning'), title),
          h('p', {}, desc))))),

  // 11. Pending
  h('section', { class: 's3-sec', id: 'pending' },
    ...secHead('ui/help', 'Still being confirmed',
      'Left open on purpose rather than guessed. These get filled in as we confirm them.'),
    h('div', { class: 's3-card' },
      h('ul', { class: 's3-list' },
        h('li', {}, 'Gold for an Awakening rank-up, and whether a failed level-up refunds any gold.'),
        h('li', {}, 'Awakening materials past A30.'),
        h('li', {}, 'Pet Shard team affixes: the full list, roll ranges and reroll costs.'),
        h('li', {}, 'Whether a natural Legendary hatch also resets the Epic pity counter.'),
        h('li', {}, 'Guild Hall Hatchery bonus per level.'),
        h('li', {}, 'Pet vs. Attack share of DPS by class at ML 50, 100–150 and 300+.')))),
);

body.append(wrap);
