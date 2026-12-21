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
    desc: 'Smooth all-rounder with extra hits, Shadow Echo chains, and Thief farming bonuses. Easy to pivot later without rebuilding your whole gear set.',
  },
  {
    name: 'Mage', tag: 'Pack clear', ic: 'classes/class-mage', color: 'var(--c-mage)',
    desc: 'Shines once fights turn into groups. Magic Blast, Wildfire, and Chain Reaction reward clearing whole packs at once.',
  },
  {
    name: 'Warrior', tag: 'Two lanes', ic: 'classes/class-warrior', color: 'var(--c-warrior)',
    desc: 'Go pure Attack Damage for big pack blows, or lean into Block and Retaliation. Retaliation still triggers on dodges and hits 50% harder on blocks.',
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
  ['Pick a direction, stay flexible', 'Don’t over-commit early. One lucky build-defining drop can steer your whole Season 3 run.'],
  ['Keep pushing Monster Levels', 'Stay in your highest biome while one-shotting. Only drop back for materials when kills slow down.'],
  ['Plan for survival by ML 70', 'Monsters suddenly hit much harder. A short revive timer still steals uptime—every second counts.'],
  ['Protect scarce currencies', 'Save Rubies, Pet Shards, and heavy reforges for upgrades you’ll keep—not stepping-stone gear.'],
];

const traps = [
  ['Ignoring survival too long', 'Everything feels fine until ML 70+, when a couple hits can drop you. Build sustain before it stalls your XP/hr.'],
  ['Over-committing too early', 'Let drops guide you before locking into expensive upgrades—one lucky piece can open a whole new lane.'],
  ['Stacking Defense outside Retaliation', 'Defense drops off against higher-ML monsters, while gear/skill DR holds steady. Save Defense for Retaliation builds.'],
  ['Spending Shards before Gold Affixes', 'Regular pet team affixes cost 5 Shards, but Gold Affixes (All Class Skills & Extra Kill Chance) cost 600.'],
  ['Using Bulwark without knowing', 'Bulwark stance gives Retaliation ×1.25 and +2% Area Damage, but it turns your Dodge completely off.'],
  ['Burning Rubies on respecs', 'Early fixes are cheap, but respec costs jump from 1 → 2 Rubies/pt at ML 50 and 3/pt at ML 100+.'],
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

  // Warm intro card
  h('section', { class: 's3-intro-card' },
    h('div', { style: 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px' },
      h('div', { class: 's3-kicker', style: 'margin-bottom:0' }, icon('features/feature-season'), 'Living Season 3 Guide'),
      h('span', { style: 'font-size:12px;color:var(--muted);font-weight:600' }, 'Last updated: Dec 21, 2026 · 2:15 AM PST (v4)')),
    h('p', {},
      'Season 3 is a completely different game once packs, the Star Map, and Pet Evolutions kick in. This guide skips the giant spreadsheet dumps and walks you through what actually makes your character feel stronger—in the order you run into it.'),
    h('p', {},
      'Welcome to Arcana Lite, by the way—our lighter, phone-friendly rebuild. We’ll keep expanding this page as Season 3 unfolds.')),

  // Horizontal jump bar
  h('nav', { class: 's3-jump', 'aria-label': 'Guide sections' },
    h('a', { href: '#basics' }, icon('ui/check'), 'The 4 habits'),
    h('a', { href: '#classes' }, icon('ui/sword'), 'Build direction'),
    h('a', { href: '#packs' }, icon('ui/layers'), 'ML & packs'),
    h('a', { href: '#survival' }, icon('ui/shield'), 'ML 70 survival'),
    h('a', { href: '#damage' }, icon('stats/stat-attack'), 'Damage & math'),
    h('a', { href: '#starmap' }, icon('ui/spark'), 'Star Map'),
    h('a', { href: '#gear' }, icon('features/feature-pet-lab'), 'Pets, runes & forge'),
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
      'With pets, the Star Map, and the enhanced class skill trees, Season 3 build variety feels almost endless. Start with a general lane, stay light on early commitments, and let a lucky build-defining drop steer the rest.'),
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
        h('strong', {}, 'Gold pet affixes (600 Shards)'),
        ', your progression takes off fast. It’s one of the biggest jumps in the whole season.')),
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
      'Pack fights in action—keeping your clears fast and deaths at zero keeps the ML loop humming.',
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
        h('strong', {}, 'Focus vs. Area Damage: '),
        'Focus Damage hits your selected target harder (not Retaliation); Area Damage copies part of each hit (including Retaliation) to the rest of the pack. Both cap at ',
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
      'Now we have the clean picture for Attack Damage, Pet Damage, and Retaliation—plus the S3 caps and stances that matter most.'),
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
        h('p', {}, 'Scales from Defense × Level ratio × Reflecting gear bonuses. It still triggers when you dodge, hits 50% harder on blocked attacks (which also cut incoming damage in half), and spreads in packs via Area Damage.'))),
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

  // Section 5: Star Map
  h('section', { class: 's3-sec', id: 'starmap' },
    ...secHead('ui/spark', '5. Star Map basics (without the stress)',
      'One point per character level, grouped into 25-point chapters. Every chapter ends in a crossing power that shapes your build.'),
    mediaFigure('star-map-art.webp', 'Stylized Star Map beacon illuminating neighboring stars',
      'Think of each Beacon as a multiplier anchor—surround it with the stars you care about most.'),
    h('div', { class: 's3-mini-grid' },
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('ui/spark'), h('strong', {}, 'Beacons do the heavy lifting')),
        h('p', {}, 'Each chapter gives three Beacons that double every lit neighbor around them. Beacons can’t touch, and a star beside two Beacons is still doubled only once—so cluster your best stats around them.')),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('ui/git'), h('strong', {}, 'Pick a crossing on purpose')),
        h('p', {}, 'Crossings come in four main flavors: Might (pure damage type), Bargain (big trade-off), Hunt (packs & target damage), and Fortune (drops, XP, or life).'))),
    h('div', { class: 's3-links' },
      linkBtn('build-planner', 'features/feature-build-studio', 'Open Build Planner'))),

  // Section 6: Pets, Runes & Forge
  h('section', { class: 's3-sec', id: 'gear' },
    ...secHead('features/feature-pet-lab', '6. Pets, runes, and the forge',
      'These three systems quietly decide how fast you climb through mid-game.'),
    mediaFigure('pet-team.webp', 'Active Legendary Season 3 pet team: Crow, Dragon, Mr. Frog, and Krowka',
      'A real mid-season Legendary lineup—prioritize Quality, useful Natures, and steady Rebirth steps.'),
    h('div', { class: 's3-mini-grid' },
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('features/feature-pet-lab'), h('strong', {}, 'Pets & Gold Affixes')),
        h('ul', {},
          h('li', {}, 'Releasing a pet refunds ', h('strong', {}, '95%'), ' of fed Essence—so you’re rarely locked in.'),
          h('li', {}, h('strong', {}, 'Trade places'), ' swaps rarity, stars, and ranks straight onto a better pet.'),
          h('li', {}, 'Regular team affixes cost 5 Shards; ', h('strong', {}, 'Gold Affixes'), ' (ACS & Extra Kill) cost ', h('strong', {}, '600 Shards'), '.'))),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('features/feature-rune-forge'), h('strong', {}, 'Runes')),
        h('ul', {},
          h('li', {}, 'Gold-farming rune sets are great right at launch, not forever.'),
          h('li', {}, 'When XP or kill speed slows, pivot into XP + Crit or Double Damage pairings.'),
          h('li', {}, 'Taking a rune off resets it to level 1 on that preset and refunds its dust.'))),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('features/feature-upgrade'), h('strong', {}, 'Forge, Trinkets & gems')),
        h('ul', {},
          h('li', {}, 'Failed upgrades build pity, making high-value main-slot pushes safer to finish.'),
          h('li', {}, 'Trinket slots open at ML 30 (or Uncommon set), ML 100, and ML 185 (+2% per tier to damage & Max Life).'),
          h('li', {}, 'Fuse 3 gems to step up rarity and pick the new gem’s family yourself.'))),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('ui/shield'), h('strong', {}, 'Set bonuses & 2H choice')),
        h('ul', {},
          h('li', {}, 'One empty slot turns the whole set bonus off—including the off-hand when wearing a 2H weapon.'),
          h('li', {}, 'We’re testing 2H vs. 1H + shield (for Retaliation’s +50% block hit) and will add the math soon.')))),
    h('div', { class: 's3-links' },
      linkBtn('pets', 'features/feature-pet-lab', 'Full Season 3 Pets Guide'),
      linkBtn('pet-planner', 'ui/calculator', 'Pet Calculator'))),

  // Section 7: Daily rhythm
  h('section', { class: 's3-sec', id: 'routine' },
    ...secHead('ui/clock', '7. A low-stress daily & weekly rhythm',
      'You don’t need to micromanage every timer. Hit the high-value check-ins and let the idle loop do the rest.'),
    h('div', { class: 's3-routine' },
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('currencies/currency-dungeon-key')),
        h('div', {},
          h('strong', {}, '8-hour Den dungeons', h('em', { class: 'freq' }, 'Daily')),
          h('span', {}, 'Reliable steady source of gold, pet eggs, and pet shards. Keep them rolling (first 30m Crypt guarantees an egg).'))),
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('stats/stat-boss-damage')),
        h('div', {},
          h('strong', {}, 'Solo Boss push', h('em', { class: 'freq' }, 'Every 3h')),
          h('span', {}, 'Re-run after a big damage jump to climb brackets and earn +1 Arcstone per fight.'))),
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('ui/spark')),
        h('div', {},
          h('strong', {}, 'Elemental Conflux', h('em', { class: 'freq' }, '60 min/day')),
          h('span', {}, 'Resets at midnight UTC. Shards drop from ML 30 and spend permanently (no refunds!).'))),
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('ui/users')),
        h('div', {},
          h('strong', {}, 'Guild Boss, Raids & missions', h('em', { class: 'freq' }, 'Daily / Weekly')),
          h('span', {}, 'Clear your daily Guild Boss, 2 daily Rift Raids, and daily missions (extra slots open at ML 50 & 100).'))))),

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
      'This page is built to evolve as more of the season opens up. Next sections on deck:'),
    h('div', { class: 's3-roadmap' },
      h('span', { class: 's3-rm-chip' }, icon('ui/compare'), '2H vs. 1H + shield math'),
      h('span', { class: 's3-rm-chip' }, icon('ui/spark'), 'Elemental Conflux guide'),
      h('span', { class: 's3-rm-chip' }, icon('stats/stat-exp-gain'), 'Mid & late ML biome benchmarks'),
      h('span', { class: 's3-rm-chip' }, icon('ui/sword'), 'More class spotlights'),
      h('span', { class: 's3-rm-chip' }, icon('ui/tag'), 'Endgame forge & Awakening checkpoints'))),
);

body.append(wrap);
