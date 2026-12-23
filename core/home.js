// Home page: compact Season 3 hub driven directly by registry.js.
// Visibility and featured slots are controlled manually via `status` and `featured`.
import { SITE, ENTRIES, header, footer, url, entryUrl, openOverlay } from './shell.js';
import { h, icon } from './ui.js';

const showHidden = new URLSearchParams(location.search).has('all');

document.title = `${SITE.name} · ${SITE.tagline}`;
document.head.append(
  h('link', { rel: 'icon', href: url('assets/arcana-app-192.png') }),
  h('meta', { name: 'theme-color', content: '#0C0A14' })
);

function getItems(category, statusFilter) {
  return ENTRIES.filter(e =>
    e.category === category &&
    (statusFilter ? statusFilter(e.status) : true)
  );
}

const liveTools = getItems('tools', s => s === 'live' || (showHidden && s === 'hidden'));
const soonTools = getItems('tools', s => s === 'soon');
const liveGuides = getItems('guides', s => s === 'live' || (showHidden && s === 'hidden'));

// Pathfinder and the Item Upgrade Calculator are equal actions sharing one destination.
const upgradeTools = liveTools.filter(e => e.id === 'pathfinder' || e.id === 'upgrade-calculator');
const secondaryTools = liveTools.filter(e => e.id !== 'pathfinder' && e.id !== 'upgrade-calculator');

// Guides: 2 featured cards side-by-side on top, remaining live guides as thin wide rows below.
const markedFeaturedGuides = liveGuides.filter(e => e.featured).slice(0, 2);
const featuredGuides = markedFeaturedGuides.length
  ? markedFeaturedGuides
  : liveGuides.slice(0, 2);
const featuredGuideSet = new Set(featuredGuides);
const otherGuides = liveGuides.filter(e => !featuredGuideSet.has(e));

function openComingSoon(triggerEl) {
  const list = h('div', { class: 'a-soon-list' },
    ...soonTools.map(tool =>
      h('div', { class: 'a-soon-row' },
        h('div', { class: 'a-soon-row-top' },
          h('strong', {}, tool.title)),
        h('p', {}, tool.blurb || ''))));

  openOverlay({
    title: 'Coming soon',
    subtitle: 'These tools are paused while Season 3 numbers are being researched.',
    triggerEl,
    label: 'Upcoming tools',
    content: [
      list,
      h('p', { class: 'a-modal-hint' }, 'Tap outside this window to close.'),
    ],
  });
}

function featuredToolCard(e) {
  return h('a', {
    class: 'ah-feature',
    href: entryUrl(e),
    style: e.accent ? `--tile:${e.accent}` : null,
  },
    h('div', { class: 'ah-feature-main' },
      h('div', { class: 'ah-feature-ic' }, icon(e.icon || 'ui/compare')),
      h('div', { class: 'ah-feature-copy' },
        h('div', { class: 'ah-kicker' }, e.meta || SITE.season),
        h('h3', {}, e.title),
        h('p', {}, e.blurb || ''))),
    h('div', { class: 'ah-feature-action' },
      h('span', { class: 'ah-cta' },
        `Open ${e.title}`,
        icon('ui/chevron'))));
}

function compactGuideCard(e) {
  const metaText = e.status === 'hidden'
    ? 'Hidden draft'
    : (e.meta || SITE.season);

  return h('a', {
    class: 'ah-card',
    href: entryUrl(e),
    style: e.accent ? `--tile:${e.accent}` : null,
  },
    h('div', { class: 'ah-card-top' },
      h('div', { class: 'ah-card-ic' }, icon(e.icon || 'ui/book')),
      h('span', { class: 'ah-card-go', 'aria-hidden': 'true' }, icon('ui/chevron'))),
    h('div', { class: 'ah-card-copy' },
      h('h3', {}, e.title),
      h('p', {}, e.blurb || '')),
    h('div', { class: 'ah-card-meta' }, metaText));
}

function thinRow(e) {
  const metaText = e.status === 'hidden'
    ? 'Hidden draft'
    : (e.meta || '');

  return h('a', {
    class: 'ah-row',
    href: entryUrl(e),
    style: e.accent ? `--tile:${e.accent}` : null,
  },
    h('div', { class: 'ah-row-ic' }, icon(e.icon || 'ui/book')),
    h('div', { class: 'ah-row-copy' },
      h('div', { class: 'ah-row-head' },
        h('strong', {}, e.title),
        metaText ? h('span', { class: 'ah-row-meta' }, metaText) : null),
      h('p', {}, e.blurb || '')),
    h('span', { class: 'ah-row-go', 'aria-hidden': 'true' }, icon('ui/chevron')));
}

const intro = h('section', { class: 'ah-intro' },
  h('div', { class: 'ah-eyebrow' }, SITE.season),
  h('h1', {}, SITE.tagline),
  h('p', {}, SITE.intro));

const soonBtn = soonTools.length
  ? h('button', {
      type: 'button',
      class: 'ah-soon-btn',
      onclick: (ev) => openComingSoon(ev.currentTarget),
    },
      icon('ui/clock'),
      `Coming soon (${soonTools.length})`)
  : null;

function compactToolCard(e, tab) {
  return h('a', {
    class: 'ah-card',
    href: entryUrl(e) + '?tab=' + tab,
    style: e.accent ? `--tile:${e.accent}` : null,
  },
    h('div', { class: 'ah-card-top' },
      h('div', { class: 'ah-card-ic' }, icon(e.icon || 'ui/compare')),
      h('span', { class: 'ah-card-go', 'aria-hidden': 'true' }, icon('ui/chevron'))),
    h('div', { class: 'ah-card-copy' },
      h('h3', {}, e.title),
      h('p', {}, e.blurb || '')),
    h('div', { class: 'ah-card-meta' }, e.meta || SITE.season));
}

const toolsSection = h('section', { class: 'ah-sec', 'aria-labelledby': 'sec-tools' },
  h('div', { class: 'ah-sec-head' },
    h('h2', { id: 'sec-tools' }, 'Tools'),
    soonBtn),
  upgradeTools.length
    ? h('div', { class: 'ah-grid' },
        ...upgradeTools.map(e => compactToolCard(e, e.id === 'upgrade-calculator' ? 'calculator' : 'pathfinder')))
    : h('div', { class: 'ah-empty' }, 'No live tools yet.'),
  secondaryTools.length
    ? h('div', { class: 'ah-list' }, ...secondaryTools.map(thinRow))
    : null);

const guidesCountLabel = `${liveGuides.length} ${liveGuides.length === 1 ? 'guide' : 'guides'}`;

const guidesSection = h('section', { class: 'ah-sec', 'aria-labelledby': 'sec-guides' },
  h('div', { class: 'ah-sec-head' },
    h('h2', { id: 'sec-guides' }, 'Guides'),
    h('span', { class: 'ah-sec-meta' }, guidesCountLabel)),
  featuredGuides.length
    ? h('div', { class: 'ah-grid' }, ...featuredGuides.map(compactGuideCard))
    : h('div', { class: 'ah-empty' }, 'No live guides yet.'),
  otherGuides.length
    ? h('div', { class: 'ah-list' }, ...otherGuides.map(thinRow))
    : null);

document.getElementById('app').replaceChildren(
  header({ back: false }),
  h('main', { class: 'a-main ah-main' }, intro, toolsSection, guidesSection),
  footer());
