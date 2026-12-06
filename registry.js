// ============================================================
// THE SITE REGISTRY — the one list of every page on Arcana.
//
// Add a page:    run  node scripts/new-page.mjs <tool|info|guide> <id> "Title"
//                (copies the template folder and adds an entry here)
// Remove a page: delete its entry here (and its folder if you want it gone for good).
// Hide a page:   set status: 'hidden'  (page still works by URL, not listed on Home)
// Tease a page:  set status: 'soon'    (shows dimmed on Home with a "Soon" badge, no folder needed)
//
// Fields
//   id        unique, matches <body data-page="..."> in the page's index.html
//   category  one of the CATEGORIES ids below
//   title     shown on Home and as the page heading
//   blurb     one line under the title
//   path      folder of the page, relative to the site root (omit for 'soon')
//   icon      file in assets/icons without .svg, e.g. 'features/feature-calculator'
//   status    'live' | 'soon' | 'hidden'
//   accent    optional color that tints just this page and its Home tile
//   badges    optional labels, e.g. ['Estimated'] (shown on the tile and page head)
//   updated   optional date string
// ============================================================

export const SITE = {
  name: 'Arcana',
  tagline: 'A companion for IdleArc',
  season: 'Season 3',
  intro: 'Tools, info and guides for IdleArc, made by players for players.',
  footer: 'Unofficial fan project. Not affiliated with IdleArc.',
};

export const CATEGORIES = [
  { id: 'tools',  title: 'Tools',  blurb: 'Calculators and planners',          icon: 'ui/calculator', open: true },
  { id: 'info',   title: 'Info',   blurb: 'Reference, data and game systems',  icon: 'ui/info' },
  { id: 'guides', title: 'Guides', blurb: 'How to play and progress',          icon: 'ui/book' },
];

export const ENTRIES = [
  // ---------- Tools ----------
  {
    id: 'ml-xp', category: 'tools', status: 'live',
    title: 'Monster Level XP', blurb: 'XP, kills and time between two Monster Levels',
    path: 'tools/ml-xp/', icon: 'stats/stat-exp-gain', badges: ['Estimated'], updated: '2026-12-05',
  },
  {
    id: 'upgrade-costs', category: 'tools', status: 'soon',
    title: 'Upgrade Costs', blurb: 'Gold and materials for every slot, up to 11 items each',
    icon: 'features/feature-upgrade',
  },
  {
    id: 'pathfinder', category: 'tools', status: 'soon',
    title: 'Pathfinder', blurb: 'Step through an item\u2019s upgrade path, biome by biome',
    icon: 'ui/compare',
  },

  // ---------- Info ----------
  {
    id: 'data-sources', category: 'info', status: 'live',
    title: 'Data & accuracy', blurb: 'Which game version each tool uses and how much to trust it',
    path: 'info/data-sources/', icon: 'ui/shield', updated: '2026-12-05',
  },

  // ---------- Guides ----------
  {
    id: 'starting-a-new-season', category: 'guides', status: 'live',
    title: 'Starting a New Season', blurb: 'Choose a direction, protect your options, keep pushing ML',
    path: 'guides/starting-a-new-season/', icon: 'features/feature-season', badges: ['by Zane'], updated: '2026-11-17',
  },

  // ---------- Templates (hidden; copy these, don't link them) ----------
  { id: '_tool-template',  category: 'tools',  status: 'hidden', title: 'Tool template',  blurb: 'Starting point for a new tool',  path: 'tools/_template/',  icon: 'ui/flask' },
  { id: '_info-template',  category: 'info',   status: 'hidden', title: 'Info template',  blurb: 'Starting point for an info page', path: 'info/_template/',   icon: 'ui/info' },
  { id: '_guide-template', category: 'guides', status: 'hidden', title: 'Guide template', blurb: 'Starting point for a guide',     path: 'guides/_template/', icon: 'ui/book' },
];
