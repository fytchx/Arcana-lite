// ============================================================
// THE SITE REGISTRY — the one list of every page on Arcana.
// ============================================================

export const SITE = {
  name: 'Arcana',
  tagline: 'A companion for IdleArc',
  season: 'Season 3',
  launchUtc: '2026-12-18T20:00:00Z', // 12:00 PM PST / 20:00 UTC
  intro: 'Tools and guides for IdleArc, made by players for players.',
  footer: 'Unofficial fan project. Not affiliated with IdleArc.',
};

export const CATEGORIES = [
  { id: 'tools',  title: 'Tools',  blurb: 'Calculators and planners',          icon: 'ui/calculator', open: true },
  { id: 'guides', title: 'Guides', blurb: 'How to play and progress',          icon: 'ui/book', open: true },
  { id: 'info',   title: 'Info',   blurb: 'Reference, data and game systems',  icon: 'ui/info', headerOnly: true },
];

export const ENTRIES = [
  // ---------- Tools ----------
  {
    id: 'ml-xp', category: 'tools', status: 'live',
    title: 'Monster Level XP', blurb: 'XP, kills and time between two Monster Levels',
    path: 'tools/ml-xp/', icon: 'stats/stat-exp-gain', badges: ['Estimated'], updated: '2026-12-05',
  },
  {
    id: 'build-planner', category: 'tools', status: 'live',
    title: 'Build Planner', blurb: 'Share Class Skills and Star Map builds with import & export',
    path: 'tools/build-planner/', icon: 'features/feature-build-studio', badges: ['Season 3'], updated: '2026-12-20',
  },
  {
    id: 'pet-planner', category: 'tools', status: 'live',
    title: 'Pet Calculator', blurb: 'Essence costs, 95% refunds, team caps & Instinct checker',
    path: 'tools/pet-planner/', icon: 'features/feature-pet-lab', badges: ['Estimated'], updated: '2026-12-20',
  },
  {
    id: 'upgrade-costs', category: 'tools', status: 'soon',
    title: 'Upgrade Costs', blurb: 'Gold and materials for every slot, up to 11 items each',
    icon: 'features/feature-upgrade',
  },
  {
    id: 'pathfinder', category: 'tools', status: 'soon',
    title: 'Pathfinder', blurb: 'Step through an item’s upgrade path, biome by biome',
    icon: 'ui/compare',
  },

  // ---------- Info ----------
  {
    id: 'data-sources', category: 'info', status: 'live',
    title: 'Data & accuracy', blurb: 'Which game version each tool uses and how much to trust it',
    path: 'info/data-sources/', icon: 'ui/shield', updated: '2026-12-18',
  },
  {
    id: 'season-3-reference', category: 'info', status: 'live',
    title: 'Season 3 Quick Reference', blurb: 'Packs, Star Map, Pet Evolutions, Trinkets, Guild Hall and balance changes',
    path: 'info/season-3-reference/', icon: 'ui/layers', badges: ['Snapshot'], updated: '2026-12-18',
  },

  // ---------- Guides ----------
  {
    id: 'starting-a-new-season', category: 'guides', status: 'hidden',
    title: 'Starting Season 3', blurb: 'Choose a build, understand packs and Star Map, protect your resources',
    path: 'guides/starting-a-new-season/', icon: 'features/feature-season', badges: ['by Zane'], updated: '2026-12-20',
  },
  {
    id: 'pets', category: 'guides', status: 'live',
    title: 'Season 3 Pets Guide', blurb: 'All 29 pets, Signatures, Natures, Instincts, team caps & Star Map math',
    path: 'guides/pets/', icon: 'features/feature-pet-lab', badges: ['Season 3'], updated: '2026-12-20',
  },
  {
    id: 'mage-s3', category: 'guides', status: 'live',
    title: 'S3 Mage Playbook', blurb: 'Mock skill trees, DPS equivalence math, pack scaling & collab notes',
    path: 'private/mage-s3/', icon: 'ui/lock', accent: '#B32ACD', badges: ['Private'], updated: '2026-12-18',
  },

  {
    id: 'season-3', category: 'guides', status: 'live',
    title: 'Season 3 Guide', blurb: 'The essentials for starting, scaling, and surviving Season 3',
    path: 'guides/season-3/', icon: 'features/feature-season', badges: ['Season 3', 'Updated'], updated: '2026-12-21',
  },

  // ---------- Templates (hidden; copy these, don't link them) ----------
  { id: '_tool-template',  category: 'tools',  status: 'hidden', title: 'Tool template',  blurb: 'Starting point for a new tool',  path: 'tools/_template/',  icon: 'ui/flask' },
  { id: '_info-template',  category: 'info',   status: 'hidden', title: 'Info template',  blurb: 'Starting point for an info page', path: 'info/_template/', icon: 'ui/info' },
  { id: '_guide-template', category: 'guides', status: 'hidden', title: 'Guide template', blurb: 'Starting point for a guide', path: 'guides/_template/', icon: 'ui/book' },
];
