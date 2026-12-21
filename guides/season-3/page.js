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
    desc: 'Go pure Attack Damage for big pack blows, or lean into Block and Retaliation. Retaliation hits your main target and spreads through Area Damage.',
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
  ['Pick one damage lane', 'Attack Damage, Pet Damage, Retaliation, or Harmony. Spreading early points across two stalls your push.'],
  ['Keep pushing Monster Levels', 'Stay in your highest biome while one-shotting. Only drop back for materials when kills slow down.'],
  ['Plan for survival by ML 70', 'Monsters suddenly hit much harder. A short revive timer still steals uptime—every second counts.'],
  ['Protect scarce currencies', 'Save Rubies, Shards, and heavy reforges for upgrades you’ll keep—not stepping-stone gear.'],
];

const traps = [
  ['Ignoring survival too long', 'Everything feels fine until ML 70+, when a couple hits can drop you. Build sustain before it stalls your XP/hr.'],
  ['Splitting focus too early', 'Early gear, runes, and Star Map points feel tight—commit to one core damage style before experimenting.'],
  ['Assuming S2 rules still apply', 'Retaliation no longer hits whole packs for free, and Legendary pet pity is now 100 eggs (Epic is 30).'],
  ['Leaving pet perks asleep', 'Watch for inactive mutations or unmet Instinct requirements on your active team—easy stats left on the table.'],
  ['Burning Rubies on respecs', 'Early fixes are cheap, but respec costs jump noticeably at ML 50 and again at ML 100+.'],
  ['Hoarding gold runes forever', 'Fortune sets are great early on, but swapping into XP, Crit, or Double Damage sets pays off fast once leveling slows.'],
];

const wrap = h('div', { class: 's3-wrap' },

  // Hero banner art
  h('figure', { class: 's3-hero-banner' },
    h('img', { src: 'images/hero-banner.webp', alt: 'Season 3 arcane combat arena illustration' })),

  // Warm intro card
  h('section', { class: 's3-intro-card' },
    h('div', { class: 's3-kicker' }, icon('features/feature-season'), 'Living Season 3 Guide'),
    h('p', {},
      'Season 3 is a completely different game once packs, the Star Map, and Pet Evolutions kick in. This guide skips the giant spreadsheet dumps and walks you through what actually makes your character feel stronger—in the order you run into it.'),
    h('p', {},
      'Welcome to Arcana Lite, by the way—our lighter, phone-friendly rebuild. We’ll keep expanding this page as Season 3 unfolds.')),

  // Horizontal jump bar
  h('nav', { class: 's3-jump', 'aria-label': 'Guide sections' },
    h('a', { href: '#basics' }, icon('ui/check'), 'The 4 habits'),
    h('a', { href: '#classes' }, icon('ui/sword'), 'Classes'),
    h('a', { href: '#packs' }, icon('ui/layers'), 'ML & packs'),
    h('a', { href: '#survival' }, icon('ui/shield'), 'ML 70 survival'),
    h('a', { href: '#damage' }, icon('stats/stat-attack'), 'Damage flow'),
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

  // Section 1: Pick a class
  h('section', { class: 's3-sec', id: 'classes' },
    ...secHead('ui/sword', '1. Pick a class you enjoy pushing',
      'Every class can clear Season 3—your damage direction matters more than chasing a flavor of the week.'),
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
        'Focus Damage hits your selected target harder; Area Damage copies part of each hit (including Retaliation) to the rest of the pack. Both cap at ',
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
        'Dying only costs a short revive timer, ',
        h('strong', {}, 'but in an idle game built on momentum, every second matters.'),
        ' Plan a sustain layer before you hit the wall so you can keep one-shotting without watching your health bar collapse.'),
      h('p', {},
        h('strong', {}, 'Example setup working right now (Mage at ML 71) without losing the one-shot:')),
      h('div', { class: 's3-survival-pills' },
        h('span', { class: 's3-s-pill' }, icon('ui/spark'), 'Soul Harvest'),
        h('span', { class: 's3-s-pill' }, icon('ui/spark'), 'Arcane Siphon'),
        h('span', { class: 's3-s-pill' }, icon('stats/stat-health'), 'Star Map healing nodes'),
        h('span', { class: 's3-s-pill' }, icon('equipment/equipment-torch'), 'Torch: Damage Reduction + Healing Bonus')),
      h('p', {},
        'Even on other classes, the same mindset applies: grab just enough healing and damage reduction to survive incoming pack hits while preserving your kill speed.'))),

  // Section 4: Damage flow
  h('section', { class: 's3-sec', id: 'damage' },
    ...secHead('stats/stat-attack', '4. How your damage actually multiplies',
      'You don’t need a calculator open to get this right. Just think of your damage as four buckets in a row.'),
    h('div', { class: 's3-flow' },
      h('div', { class: 's3-step' },
        h('div', { class: 's3-step-tag' }, 'Step 1'),
        h('strong', {}, 'Base flat'),
        h('small', {}, 'Weapon damage, flat jewelry stats, and flat star bonuses.')),
      h('div', { class: 's3-step' },
        h('div', { class: 's3-step-tag' }, 'Step 2'),
        h('strong', {}, 'Additive sum'),
        h('small', {}, 'Core stat scaling, class skill %, affixes, and talismans added together.')),
      h('div', { class: 's3-step is-mult' },
        h('div', { class: 's3-step-tag' }, 'Step 3 · Big'),
        h('strong', {}, 'Multipliers'),
        h('small', {}, 'Pets, runes, guild, trinkets, boosts, and constellations each multiply separately.')),
      h('div', { class: 's3-step' },
        h('div', { class: 's3-step-tag' }, 'Step 4'),
        h('strong', {}, 'Post-base flat'),
        h('small', {}, 'Extra flat damage from sources like runes and guild added on top.'))),
    h('div', { class: 's3-card' },
      h('p', {},
        h('strong', {}, 'The practical takeaway: '),
        'because Step 3 bonuses multiply against each other instead of pooling together, unlocking a modest bonus in a new category (like a fresh rune set, pet power, or guild buff) often hits harder than squeezing a bit more out of a stat you already stacked.'))),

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
        h('div', { class: 's3-mini-head' }, icon('features/feature-pet-lab'), h('strong', {}, 'Pets')),
        h('ul', {},
          h('li', {}, 'Releasing a pet refunds ', h('strong', {}, '95%'), ' of fed Essence—so you’re rarely locked in.'),
          h('li', {}, h('strong', {}, 'Trade places'), ' swaps stars, rank, and stages straight onto a better pet.'),
          h('li', {}, 'Check your active team for sleeping mutations or unmet Instinct conditions.'))),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('features/feature-rune-forge'), h('strong', {}, 'Runes')),
        h('ul', {},
          h('li', {}, 'Gold-farming rune sets are great right at launch, not forever.'),
          h('li', {}, 'When XP or kill speed slows, pivot into XP + Crit or Double Damage pairings.'),
          h('li', {}, 'Upgrade the runes you actually plan to keep rather than dusting every slot evenly.'))),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('features/feature-upgrade'), h('strong', {}, 'Forge & gems')),
        h('ul', {},
          h('li', {}, 'Failed upgrades build pity, making high-value main-slot pushes safer to finish.'),
          h('li', {}, 'Reforging has a tight cap—save it for gear that will stick around for a while.'),
          h('li', {}, 'Fuse spare rough gems into cut gems when you’re ready to socket keeper jewelry.'))),
      h('div', { class: 's3-mini-card' },
        h('div', { class: 's3-mini-head' }, icon('ui/shield'), h('strong', {}, 'Set bonuses & 2H choice')),
        h('ul', {},
          h('li', {}, 'Running a 2H weapon leaves the off-hand empty, which can hold back a full 10/10 set bonus.'),
          h('li', {}, 'We’re testing 2H vs. 1H + shield (for Retaliation block bonus) and will add the math soon.')))),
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
          h('span', {}, 'Reliable steady source of gold, pet eggs, and pet shards. Keep them rolling.'))),
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('stats/stat-boss-damage')),
        h('div', {},
          h('strong', {}, 'Solo Boss push', h('em', { class: 'freq' }, 'After upgrades')),
          h('span', {}, 'Re-run after a big damage jump (new Legendary pet, rune set, or weapon) to climb brackets and grab extra crafting mats.'))),
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('ui/spark')),
        h('div', {},
          h('strong', {}, 'Elemental Conflux', h('em', { class: 'freq' }, 'Daily cap')),
          h('span', {}, 'Don’t forget your daily Conflux shard cap (100/day) when you’re actively online.'))),
      h('div', { class: 's3-ritem' },
        h('div', { class: 's3-ritem-ic' }, icon('ui/users')),
        h('div', {},
          h('strong', {}, 'Guild Boss & missions', h('em', { class: 'freq' }, 'Weekly')),
          h('span', {}, 'Clear your 7 weekly guild boss attempts, daily salvage missions, and weekly/Season Pass claims before reset.'))))),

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
      h('span', { class: 's3-rm-chip' }, icon('ui/tag'), 'Endgame forge & enchant checkpoints'))),
);

body.append(wrap);
