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
  const href = e ? entryUrl(e) : null;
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
];

const caps = [
  ['Area Damage', '100%'],
  ['Focus Damage', '100%'],
  ['Boss Damage', '100%'],
  ['Attack → Pet', '75%'],
  ['Dodge', '90%'],
  ['DR Soft Cap', '95% (max 99%)'],
  ['Crit > 100%', '+1% Crit Dmg'],
  ['Double Dmg > 100%', 'Triple+'],
];

const wrap = h('div', { class: 's3-wrap' },

  // Hero banner art
  h('figure', { class: 's3-hero-banner' },
    h('img', { src: 'images/hero-banner.webp', alt: 'Season 3 arcane combat arena illustration' })),

  // Warm intro card with visible timestamp
  h('section', { class: 's3-intro-card' },
    h('div', { style: 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px' },
      h('div', { class: 's3-kicker', style: 'margin-bottom:0' }, icon('features/feature-season'), 'Living Season 3 Guide'),
      h('span', { style: 'font-size:12px;color:var(--muted);font-weight:600' }, 'Last updated: Dec 21, 2026 · 3:40 AM PST (v5)')),
    h('p', {},
      'Season 3 plays completely differently once packs, the Star Map, and Pet Evolutions kick in. This combines our starter guide with everything we’ve learned live—built for newer players first, and expanding every step of the season.'),
    h('p', {},
      'Welcome to Arcana Lite—our lighter, phone-friendly rebuild. Bookmark this one and check back as new sections drop.')),

  // Horizontal jump bar
  h('nav', { class: 's3-jump', 'aria-label': 'Guide sections' },
    h('a', { href: '#basics' }, icon('ui/check'), '4 habits'),
    h('a', { href: '#classes' }, icon('ui/sword'), 'Build direction'),
    h('a', { href: '#packs' }, icon('ui/layers'), 'ML & packs'),
    h('a', { href: '#survival' }, icon('ui/shield'), 'ML 70 survival'),
    h('a', { href: '#damage' }, icon('stats/stat-attack'), 'Damage & math'),
    h('a', { href: '#starmap' }, icon('ui/spark'), 'Star Map & Conflux'),
    h('a', { href: '#gear' }, icon('features/feature-pet-lab'), 'Pets & runes'),
    h('a', { href: '#routine' }, icon('ui/clock'), 'Daily rhythm'),
    h('a', { href: '#traps' }, icon('ui/warning'), 'Traps')),

  // Section 0: 4 habits
  h('section', { class: 's3-sec', id: 'basics' },
    ...secHead('ui/check', 'The 4 habits that carry a season',
      'If you remember nothing else from this guide, stick to these four.'),
    h('div', { class: 's3-habits' },
      ...habits.map(([title, text], i) =>
        h('div', { class: 's3-habit' },
          h('div', { class: 's3-habit-num' }, String(i + 1)),
          h('div', {}, h('strong', {}, title), h('span', {}, text)))))),

  // Section 1: Pick a direction & let RNG decide
  h('section', { class: 's3-sec', id: 'classes' },
    ...secHead('ui/sword', '1. Pick a direction—then let RNG decide',
      'With pets, the Star Map, and the enhanced class skill trees, Season 3 build variety feels almost endless. Stay cautious and flexible early—special drops like Sage Diadem, Berserker Grips, a great pet mutation, or a Mythic drop bonus can steer your whole run.'),
    h('div', { class: 's3-card' },
      h('p', {},
        h('strong', {}, 'The ACS power spike: '),
        'once you start pulling ',
        h('strong', {}, 'All Class Skills (ACS)'),
        ' from your ',
        h('strong', {}, 'torch'),
        ', ',
        h('strong', {}, 'Sage Diadem'),
        ', and ',
        h('strong', {}, 'Gold pet affixes'),
        ', your progression takes off fast. Always think twice before salvaging, reforging, or releasing anything that might synergize later.')),
    h('div', { class: 's3-classes' },
      ...classes.map(c =>
        h('div', { class: 's3-class-card', style: `--cls:${c.color}` },
          h('div', { class: 's3-class-top' },
            h('div', { class: 's3-class-ic' }, icon(c.ic)),
            h('strong', {}, c.name),
            h('span', { class: 's3-class-tag' }, c.tag)),
          h('p', {}, c.desc))))),

  // Section 2: ML loop & packs + live looping combat GIF
  h('section', { class: 's3-sec', id: 'packs' },
    ...secHead('ui/layers', '2. Monster Levels and pack fights',
      'From ML 5 onward, monsters start grouping up—up to five at once, each hitting at full strength and paying full rewards.'),
    mediaFigure('combat-loop.gif', 'Season 3 combat arena loop showing pack fights',
      'Pack fights in action—keeping clears fast and deaths at zero keeps the ML loop humming.',
      'is-arena'),
    h('div', { class: 's3-card' },
      h('p', {},
        h('strong', {}, 'The one-shot loop: '),
        'stay in your highest unlocked biome as long as you consistently one-shot its strongest monster (',
        h('strong', {}, '+10% ML XP'),
        ')—or even its weakest (',
        h('strong', {}, '−10% ML XP'),
        '). Backtrack only when materials actually unlock an upgrade, then snap right back to pushing.'),
      h('p', {},
        h('strong', {}, 'Pack controls & damage: '),
        'tap a monster to focus it, or set ',
        h('strong', {}, 'Settings → Combat → Attack first'),
        ' and ',
        h('strong', {}, 'Finish the monster'),
        '. Focus Damage boosts hits on your selected target (not Retaliation); Area Damage copies part of each hit (including Retaliation) to the rest of the pack. Both cap at ',
        h('strong', {}, '100%'),
        '.')),
    h('div', { class: 's3-pack-strip', 'aria-label': 'Base pack chance by Monster Level' },
      ...packTiers.map(([ml, pct, val]) =>
        h('div', { class: 's3-pack-cell' },
          h('span', { class: 'ml' }, ml),
          h('span', { class: 'pct' }, pct),
          h('div', { class: 's3-pack-bar' }, h('i', { style: `width:${val}%` }))))),
    h('div', { class: 's3-links' },
      linkBtn('ml-xp', 'stats/stat-exp-gain', 'Monster Level XP Calculator'))),

  // Section 3: Survival spike at ML 70
  h('section', { class: 's3-sec', id: 'survival' },
    ...secHead('ui/shield', '3. Don’t get caught off guard around ML 70',
      'Survival is easy to ignore early on—until monsters suddenly start hitting like a truck.'),
    h('div', { class: 's3-survival' },
      h('p', {},
        'Dying only costs a short revive timer (and loses a kill at your top ML), ',
        h('strong', {}, 'so every second matters.'),
        ' Every class has a ',
        h('strong', {}, 'life on hit or life on kill'),
        ' skill you can invest in—pair it with a few smart gear rolls and Talismans so you keep your one-shot intact.'),
      h('div', { class: 's3-slot-grid' },
        h('div', { class: 's3-slot-item' },
          h('strong', {}, icon('equipment/equipment-torch'), 'Torch'),
          h('span', {}, 'Damage Reduction, Dodge, and Healing Bonus (boosts all life on hit/kill, including the base 5/kill).')),
        h('div', { class: 's3-slot-item' },
          h('strong', {}, icon('equipment/equipment-ring'), 'Rings & Amulet'),
          h('span', {}, 'Life on hit or life on kill to keep your bar topped up during packs.')),
        h('div', { class: 's3-slot-item' },
          h('strong', {}, icon('equipment/equipment-chest'), 'Helm, Chest, Gloves & Boots'),
          h('span', {}, 'Dodge and Damage Reduction. Skip Defense unless you’re Retaliation (gear DR holds steady against higher MLs).')),
        h('div', { class: 's3-slot-item' },
          h('strong', {}, icon('ui/spark'), 'Special items & Talismans'),
          h('span', {}, h('strong', {}, 'Wardplate'), ' and ', h('strong', {}, 'Bloodweave Vest'), ' carry DR and Healing as ', h('strong', {}, 'base stats'), '. ', h('strong', {}, 'Talisman of Iron'), ' (up to +12% DR) and ', h('strong', {}, 'Recovery'), ' also help big time.'))),
      h('p', {},
        h('strong', {}, 'Same rule for drop bonuses & pets: '),
        'skip Defense on drop bonuses unless you’re Retaliation. Reserve pet slots for build enhancements rather than going out of your way for defense.'))),

  // Section 4: Damage flow & verified math rules
  h('section', { class: 's3-sec', id: 'damage' },
    ...secHead('stats/stat-attack', '4. How all 3 damage types stack',
      'Keep the Attack Damage order, Pet/Retaliation rules, and key S3 caps in mind when weighing upgrades.'),
    h('div', { class: 's3-flow' },
      h('div', { class: 's3-step' },
        h('div', { class: 's3-step-tag' }, 'Step 1'),
        h('strong', {}, 'Base flat'),
        h('small', {}, 'Weapon damage, flat jewelry stats, and Star Map flat bonuses.')),
      h('div', { class: 's3-step' },
        h('div', { class: 's3-step-tag' }, 'Step 2'),
        h('strong', {}, 'Additive sum'),
        h('small', {}, 'Affixes, class skills, item STR/INT, and Talisman attack % added together.')),
      h('div', { class: 's3-step is-mult' },
        h('div', { class: 's3-step-tag' }, 'Step 3 · Big'),
        h('strong', {}, 'Multipliers'),
        h('small', {}, 'Pets, drops, runes, non-item STR/INT, guild, gear sets, gems, trinkets, boosts, stance & Star Map.')),
      h('div', { class: 's3-step' },
        h('div', { class: 's3-step-tag' }, 'Step 4'),
        h('strong', {}, 'Added flat'),
        h('small', {}, 'Runes flat and Guild flat layered on top of the base before multipliers.'))),
    h('div', { class: 's3-mini-grid' },
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('features/feature-pet-lab'), h('strong', {}, 'Pet Damage (multiplicative!)')),
        h('p', {}, 'Every bonus to Pet Damage multiplies on top of the others (affixes, Dexterity +0.1%/pt, Intelligence +0.05%/pt, Guild, Gear Sets, Trinkets, Time Boost), with Guild flat added to base. Heads-up: daggers lower Pet Damage slightly.')),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('stats/stat-retaliation'), h('strong', {}, 'Retaliation (Block & Dodge friendly)')),
        h('p', {}, 'Scales from Defense × Level ratio × Reflecting gear bonuses. Still triggers when you dodge, hits 50% harder on blocked attacks (which also cut incoming damage in half), and spreads in packs via Area Damage.'))),
    h('div', { class: 's3-card' },
      h('p', {},
        h('strong', {}, 'Combat stances: '),
        h('strong', {}, 'Aggressive'), ' (+25% AD) · ',
        h('strong', {}, 'Beastmaster'), ' (+25% Pet) · ',
        h('strong', {}, 'Harmony'), ' (default, scales with highest ML—best when AD & Pet are balanced) · ',
        h('strong', {}, 'Bulwark'), ' (Retaliation ×1.25, +2% Area Damage, ',
        h('strong', {}, 'turns Dodge off'), ').')),
    h('div', { class: 's3-math-grid' },
      h('div', { class: 's3-math-box' },
        h('div', { class: 's3-math-val' }, '30% – 70%'),
        h('strong', {}, 'Harmony crossover'),
        h('small', {}, 'Pet < 30% of DPS → pure Attack wins. Pet > 70% → pure Pet wins. In between → Harmony (70% to both) wins.')),
      h('div', { class: 's3-math-box' },
        h('div', { class: 's3-math-val' }, '+8.7%'),
        h('strong', {}, 'Bargain vs. Steady'),
        h('small', {}, 'A +25% Bargain crossing over +15% Steady is 1.25 ÷ 1.15 − 1 = +8.7% real uplift, not a flat +10%.')),
      h('div', { class: 's3-math-box' },
        h('div', { class: 's3-math-val' }, '1 → 2 → 3'),
        h('strong', {}, 'Ruby respec cliffs'),
        h('small', {}, 'Respecs cost 1 Ruby/pt before ML 50, jump to 2/pt at ML 50–99, and hit 3/pt at ML 100+.'))),
    h('div', { class: 's3-card' },
      h('p', { style: 'margin-bottom:8px' }, h('strong', {}, 'Caps & overflow rules worth knowing:')),
      h('div', { class: 's3-caps-row' },
        ...caps.map(([name, val]) =>
          h('span', { class: 's3-cap-chip' }, `${name}: `, h('strong', {}, val)))))),

  // Section 5: Star Map & Elemental Conflux
  h('section', { class: 's3-sec', id: 'starmap' },
    ...secHead('ui/spark', '5. Star Map & Elemental Conflux',
      'Two big permanent-feeling systems where a little patience saves a lot of regret.'),
    mediaFigure('star-map-art.webp', 'Stylized Star Map beacon illuminating neighboring stars',
      'Think of each Beacon as a multiplier anchor—surround it with the stars you care about most.'),
    h('div', { class: 's3-mini-grid' },
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('ui/spark'), h('strong', {}, 'Star Map Beacons & crossings')),
        h('p', {}, 'One point per level, 25-point chapters. Each chapter has 3 Beacons that double lit neighbors (Beacons can’t touch; no double-doubling). Crossings fall into Might, Bargain, Hunt, and Fortune.')),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('ui/warning'), h('strong', {}, 'Elemental Conflux (no refunds!)')),
        h('p', {}, 'Runs 60 min/day (resets midnight UTC), with Elemental Shards dropping from ML 30. Since spent shards never come back, wait until you’re committed to a specific pet type before investing them.'))),
    h('div', { class: 's3-links' },
      linkBtn('build-planner', 'features/feature-build-studio', 'Open Build Planner'))),

  // Section 6: Pets & Runes (tightened per user feedback — no Forge/Trinkets/Gems/Set bonuses)
  h('section', { class: 's3-sec', id: 'gear' },
    ...secHead('features/feature-pet-lab', '6. Pets, Runes & smart resource discipline',
      'This is where cautious planning separates smooth climbs from stalled accounts.'),
    mediaFigure('pet-team.webp', 'Active Legendary Season 3 pet team: Crow, Dragon, Mr. Frog, and Krowka',
      'A real mid-season Legendary lineup—prioritize Quality, useful Natures, and steady Rebirth steps.'),
    h('div', { class: 's3-mini-grid' },
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('features/feature-pet-lab'), h('strong', {}, 'Pets, Affixes & Talismans')),
        h('ul', {},
          h('li', {}, 'Hatching pity: ', h('strong', {}, 'Epic within 30 eggs'), ', ', h('strong', {}, 'Legendary within 100'), '. Releasing refunds ', h('strong', {}, '95%'), ' of fed Essence.'),
          h('li', {}, h('strong', {}, 'Trade places'), ' swaps rarity, stars, and ranks straight onto a better pet.'),
          h('li', {}, 'Regular team affixes start cheap and ', h('strong', {}, 'scale up as they level'), '; ', h('strong', {}, 'Gold Affixes'), ' (ACS & Extra Kill) start at ', h('strong', {}, '600 Shards'), '.'),
          h('li', {}, 'Don’t rush ACS until your bigger early spikes are done—for example leveling a damage talisman to ', h('strong', {}, '+9'), ' and sacrificing another max talisman for ', h('strong', {}, '+75% Crit Damage'), '.'))),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('features/feature-rune-forge'), h('strong', {}, 'Runes (read this twice!)')),
        h('ul', {},
          h('li', {}, 'Early on, fit the best runewords for whatever drops. ', h('strong', {}, '1×3, 3×1, and 2×2'), ' runes are fine early, then auto-salvage them ASAP for dust ', h('em', {}, '(premium feature)'), '.'),
          h('li', {}, h('strong', {}, 'NEVER salvage 1×1 runes.'), ' Hold off-build 1×1s until you have 3 so you can reforge for the type you need.'),
          h('li', {}, 'Don’t reforge an on-build 1×1 just for a bad secondary—save it for later when ', h('strong', {}, 'Runic Cores'), ' are common and reroll the secondary for ', h('strong', {}, '25 cores'), '.'),
          h('li', {}, h('strong', {}, 'Awakening gate:'), ' your weakest rune caps the runeword. One rune left at level 24 turns off Awakening for the whole runeword.')))),
    h('div', { class: 's3-links' },
      linkBtn('pets', 'features/feature-pet-lab', 'Full Season 3 Pets Guide'),
      linkBtn('pet-planner', 'ui/calculator', 'Pet Calculator'))),

  // Section 7: Daily rhythm, Guild Hall & Presets
  h('section', { class: 's3-sec', id: 'routine' },
    ...secHead('ui/clock', '7. Daily rhythm, Guild Hall & presets',
      'Hit the high-value check-ins and let the idle loop handle the rest.'),
    h('div', { class: 's3-routine' },
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('currencies/currency-dungeon-key')),
        h('div', {},
          h('strong', {}, '8-hour Den dungeons', h('em', { class: 'freq' }, 'Daily')),
          h('span', {}, 'Popular cadence: run an 8h Pet Den, reset cooldown with Arcstone, run a second 8h Den, then fit in a few 30m or a 2h run before reset. Strong—just watch your Arcstone spend.'))),
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('ui/users')),
        h('div', {},
          h('strong', {}, 'Guild Hall rooms', h('em', { class: 'freq' }, 'Always on')),
          h('span', {}, 'Extremely important! Park your character in 2 rooms for passive bonuses—which rooms are available depends on what your guild builds up.'))),
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('stats/stat-boss-damage')),
        h('div', {},
          h('strong', {}, 'Auto presets for Boss / Tower / Dungeons', h('em', { class: 'freq' }, 'Every 3h boss')),
          h('span', {}, 'Auto-switching presets (premium feature) let you run a pure-damage setup for Solo Boss (+1 Arcstone every 3h), Tower, and Dungeons instead of your farming gear.'))),
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('ui/check')),
        h('div', {},
          h('strong', {}, 'Guild Boss, Raids & missions', h('em', { class: 'freq' }, 'Daily')),
          h('span', {}, 'Clear your daily Guild Boss, 2 Rift Raids, and daily missions (extra slots open at ML 50 & 100).'))))),

  // Section 8: Traps
  h('section', { class: 's3-sec', id: 'traps' },
    ...secHead('ui/warning', '8. Common traps to skip',
      'Small mistakes that cost time or scarce currency if nobody warns you first.'),
    h('div', { class: 's3-traps' },
      ...traps.map(([title, desc]) =>
        h('div', { class: 's3-trap' },
          h('strong', {}, icon('ui/warning'), title),
          h('p', {}, desc))))),

  // Section 9: Roadmap
  h('section', { class: 's3-sec', id: 'roadmap' },
    ...secHead('ui/layers', 'Growing through Season 3',
      'This guide updates every step of the season. Next sections on deck:'),
    h('div', { class: 's3-roadmap' },
      h('span', { class: 's3-rm-chip' }, icon('ui/compare'), '2H vs. 1H + shield Retaliation math'),
      h('span', { class: 's3-rm-chip' }, icon('ui/spark'), 'Elemental Conflux deep dive'),
      h('span', { class: 's3-rm-chip' }, icon('stats/stat-exp-gain'), 'Mid & late ML biome benchmarks'),
      h('span', { class: 's3-rm-chip' }, icon('ui/sword'), 'More class spotlights'))),
);

body.append(wrap);
