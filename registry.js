// ============================================================
// THE SITE REGISTRY — the one list of every page on Arcana.
// ============================================================

export const SITE = {
  name: 'Arcana',
  tagline: 'A companion for IdleArc',
  season: 'Season 3',
  launchUtc: '2026-12-18T20:00:00Z', // 12:00 PM PST / 20:00 UTC
  intro: 'Focused tools and guides for IdleArc Season 3.',
  footer: 'Unofficial fan project. Not affiliated with IdleArc.',
};

export const CATEGORIES = [
  { id: 'tools',  title: 'Tools',  blurb: 'Calculators and planners',         icon: 'ui/calculator', open: true },
  { id: 'guides', title: 'Guides', blurb: 'How to play and progress',         icon: 'ui/book', open: true },
  { id: 'info',   title: 'Info',   blurb: 'About Arcana and Season 3 status', icon: 'ui/info', headerOnly: true },
];

export const ENTRIES = [
  // ---------- Tools ----------
  {
    id: 'pathfinder', category: 'tools', status: 'live',
    title: 'Pathfinder', blurb: 'Browse the exact material cost and success chance for a single upgrade step',
    meta: 'Season 3 · Single-item progression',
    path: 'tools/pathfinder/', icon: 'ui/compare', badges: ['Season 3'], updated: '2026-12-26',
  },
  {
    id: 'upgrade-calculator', pageId: 'pathfinder', category: 'tools', status: 'live',
    title: 'Item Upgrade Calculator', blurb: 'Calculate material costs for 1–11 identical items',
    meta: 'Season 3 · 1–11 items',
    path: 'tools/pathfinder/', icon: 'features/feature-upgrade', badges: ['Season 3'], updated: '2026-12-26',
  },
  {
    id: 'build-planner', category: 'tools', status: 'live',
    title: 'Build Planner', blurb: 'Set up skills, Star Board, pets and gear, then share it in one link',
    meta: 'Skills · Star Board · Pets · Trinkets',
    path: 'tools/build-planner/', icon: 'features/feature-build-studio', badges: ['Season 3'], updated: '2026-12-23',
  },
  {
    id: 'item-codex', category: 'tools', status: 'live',
    title: 'Item Codex', blurb: 'Search any base item: tier names, implicit ranges, and values at any forge level or awakening',
    meta: 'Season 3 · 40 base items',
    path: 'tools/item-codex/', icon: 'ui/book', badges: ['Season 3'], updated: '2026-12-25',
  },
  {
    id: 'pet-planner', category: 'tools', status: 'live',
    title: 'Pet Calculator', blurb: 'Essence to grow a pet, mutation and Instinct scaling, Boost odds and costs',
    meta: 'Season 3 · Pet growth',
    path: 'tools/pet-planner/', icon: 'features/feature-pet-lab', badges: ['Season 3'], updated: '2026-12-25',
  },

  // ---------- Info ----------
  {
    id: 'data-sources', category: 'info', status: 'live',
    title: 'About Arcana', blurb: 'What is live for Season 3, what is being researched, and how to help',
    path: 'info/data-sources/', icon: 'ui/info', updated: '2026-12-22',
  },
  {
    id: 'season-3-reference', category: 'info', status: 'hidden',
    title: 'Season 3 Quick Reference', blurb: 'Packs, Star Map, Pet Evolutions, Trinkets, Guild Hall and balance changes',
    path: 'info/season-3-reference/', icon: 'ui/layers', badges: ['Snapshot'], updated: '2026-12-18',
  },

  // ---------- Guides ----------
  {
    id: 'season-3', category: 'guides', status: 'live', featured: true,
    title: 'Season 3 Guide', blurb: 'Starting out, gear and awakening, pets, Star Map and traps, all in one guide',
    meta: 'Season 3 · Pets included',
    path: 'guides/season-3/', icon: 'features/feature-season', badges: ['Season 3'], updated: '2026-12-26',
  },
  {
    // Merged into the Season 3 Guide (#pets) on 2026-12-26; page kept so old links land somewhere.
    id: 'pets', category: 'guides', status: 'hidden',
    title: 'Season 3 Pets Guide', blurb: 'All 29 pets, Signatures, Natures, Instincts, team caps & Star Map math',
    meta: 'Season 3 · Pets reference',
    path: 'guides/pets/', icon: 'features/feature-pet-lab', badges: ['Season 3'], updated: '2026-12-20',
  },
  {
    // Hidden for now (Zane, 2026-12-26).
    id: 'mage-s3', category: 'guides', status: 'hidden',
    title: 'S3 Mage Playbook', blurb: 'Mock skill trees, DPS equivalence math, and pack scaling notes',
    meta: 'In progress',
    path: 'private/mage-s3/', icon: 'features/feature-season', accent: '#B32ACD', badges: ['In progress'], updated: '2026-12-22',
  },

  // ---------- Templates (hidden; copy these, don't link them) ----------
  { id: '_tool-template',  category: 'tools',  status: 'hidden', title: 'Tool template',  blurb: 'Starting point for a new tool',  path: 'tools/_template/',  icon: 'ui/flask' },
  { id: '_info-template',  category: 'info',   status: 'hidden', title: 'Info template',  blurb: 'Starting point for an info page', path: 'info/_template/', icon: 'ui/info' },
  { id: '_guide-template', category: 'guides', status: 'hidden', title: 'Guide template', blurb: 'Starting point for a guide', path: 'guides/_template/', icon: 'ui/book' },
];
