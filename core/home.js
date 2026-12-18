// Home page: hero + search + open category sections built from registry.js.
// You shouldn't need to edit this to add pages; edit registry.js instead.
import { SITE, CATEGORIES, ENTRIES, header, footer, url, entryUrl, badge } from './shell.js';
import { h, icon } from './ui.js';

const showHidden = new URLSearchParams(location.search).has('all');

document.title = `${SITE.name} · ${SITE.tagline}`;
document.head.append(
  h('link', { rel: 'icon', href: url('assets/arcana-app-192.png') }),
  h('meta', { name: 'theme-color', content: '#0C0A14' })
);

function searchKey(e) {
  return `${e.title} ${e.blurb || ''} ${e.category} ${(e.badges || []).join(' ')}`.toLowerCase();
}

function liveTile(e) {
  return h('a', {
    class: 'a-tile',
    href: entryUrl(e),
    style: e.accent ? `--tile:${e.accent}` : null,
    'data-search': searchKey(e),
  },
    h('div', { class: 'a-tile-ic' }, icon(e.icon || 'ui/spark')),
    h('div', { class: 'a-tile-body' },
      h('div', { class: 'a-tile-head' },
        h('strong', {}, e.title),
        ...(e.status === 'hidden' ? [badge('Hidden')] : []),
        ...(e.badges || []).map(badge)),
      h('small', {}, e.blurb || '')),
    h('span', { class: 'a-tile-go' }, icon('ui/chevron')));
}

function soonCard(e) {
  return h('div', {
    class: 'a-soon-card',
    style: e.accent ? `--tile:${e.accent}` : null,
    'data-search': searchKey(e),
  },
    h('div', { class: 'a-soon-top' },
      h('span', { class: 'a-soon-ic' }, icon(e.icon || 'ui/spark')),
      badge('Soon')),
    h('strong', {}, e.title),
    h('small', {}, e.blurb || ''));
}

function section(c) {
  const items = ENTRIES.filter(e => e.category === c.id && (showHidden || e.status !== 'hidden'));
  const liveItems = items.filter(e => e.status !== 'soon');
  const soonItems = items.filter(e => e.status === 'soon');
  const isSearchOnly = !!c.headerOnly && !showHidden;

  return h('section', {
    class: 'a-sec' + (isSearchOnly ? ' is-search-only' : ''),
    'data-cat': c.id,
    hidden: isSearchOnly,
  },
    h('div', { class: 'a-sec-head' },
      h('span', { class: 'a-sec-ic' }, icon(c.icon)),
      h('h2', {}, c.title),
      h('span', { class: 'a-sec-count', title: `${liveItems.length} live` }, String(liveItems.length))),
    liveItems.length ? h('div', { class: 'a-sec-list' }, ...liveItems.map(liveTile)) : null,
    soonItems.length ? h('div', { class: 'a-soon-grid' }, ...soonItems.map(soonCard)) : null,
    !items.length ? h('div', { class: 'a-note' }, 'Nothing here yet.') : null);
}

const toolCount = ENTRIES.filter(e => e.category === 'tools' && e.status === 'live').length;
const guideCount = ENTRIES.filter(e => e.category === 'guides' && e.status === 'live').length;
const soonCount = ENTRIES.filter(e => e.status === 'soon').length;
const fallbackMeta = [
  `${toolCount} ${toolCount === 1 ? 'tool' : 'tools'}`,
  `${guideCount} ${guideCount === 1 ? 'guide' : 'guides'}`,
  ...(soonCount ? [`${soonCount} soon`] : []),
].join(' · ');

const heroMeta = h('span', { class: 'a-hero-meta' }, fallbackMeta);
const launchTs = SITE.launchUtc ? Date.parse(SITE.launchUtc) : NaN;

function updateCountdown() {
  if (!Number.isFinite(launchTs)) return;
  const diff = launchTs - Date.now();
  if (diff <= 0) {
    heroMeta.textContent = fallbackMeta;
    return;
  }
  const mins = Math.ceil(diff / 60000);
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  heroMeta.textContent = hrs > 0 ? `Launches in ${hrs}h ${rem}m` : `Launches in ${rem}m`;
}

if (Number.isFinite(launchTs) && launchTs > Date.now()) {
  updateCountdown();
  const timer = setInterval(() => {
    updateCountdown();
    if (Date.now() >= launchTs) clearInterval(timer);
  }, 30000);
}

const hero = h('section', { class: 'a-hero' },
  h('div', { class: 'a-hero-top' },
    h('span', { class: 'a-hero-pill' }, SITE.season),
    heroMeta),
  h('h1', {}, SITE.tagline),
  h('p', {}, SITE.intro));

const search = h('input', {
  class: 'a-input a-search-input',
  type: 'search',
  placeholder: 'Search tools, guides & info',
  'aria-label': 'Search tools, guides and info',
});
const searchWrap = h('div', { class: 'a-search-wrap' },
  h('span', { class: 'a-search-ic', 'aria-hidden': 'true' }, icon('ui/search')),
  search);

const emptyState = h('div', { class: 'a-note', hidden: true }, 'No matching tools, guides, or info pages.');
const sections = h('div', { class: 'a-sections' }, ...CATEGORIES.map(section), emptyState);

search.addEventListener('input', () => {
  const q = search.value.trim().toLowerCase();
  let totalHits = 0;
  sections.querySelectorAll('.a-sec').forEach(sec => {
    const searchOnly = sec.classList.contains('is-search-only');
    let hits = 0;
    sec.querySelectorAll('[data-search]').forEach(el => {
      const ok = !q || el.dataset.search.includes(q);
      el.hidden = !ok;
      if (ok) hits++;
    });
    const soonGrid = sec.querySelector('.a-soon-grid');
    if (soonGrid) soonGrid.hidden = ![...soonGrid.querySelectorAll('[data-search]')].some(el => !el.hidden);
    const liveList = sec.querySelector('.a-sec-list');
    if (liveList) liveList.hidden = ![...liveList.querySelectorAll('[data-search]')].some(el => !el.hidden);
    sec.hidden = q ? !hits : searchOnly;
    if (!sec.hidden) totalHits += hits;
  });
  emptyState.hidden = !q || totalHits > 0;
});

document.getElementById('app').replaceChildren(
  header({ back: false }),
  h('main', { class: 'a-main a-stack' }, hero, searchWrap, sections),
  footer());
