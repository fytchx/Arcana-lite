// Home page: hero + expandable categories built from registry.js. You shouldn't need to edit this
// to add pages; edit registry.js instead.
import { SITE, CATEGORIES, ENTRIES, header, footer, url, entryUrl, badge } from './shell.js';
import { h, icon, store } from './ui.js';

const saved = store('home');
const state = saved.get({ open: Object.fromEntries(CATEGORIES.map(c => [c.id, !!c.open])) });
const showHidden = new URLSearchParams(location.search).has('all');

document.title = `${SITE.name} · ${SITE.tagline}`;
document.head.append(h('link', { rel: 'icon', href: url('assets/arcana-app-192.png') }), h('meta', { name: 'theme-color', content: '#0C0A14' }));

function tile(e) {
  const live = e.status !== 'soon';
  const tag = live ? 'a' : 'div';
  return h(tag, { class: 'a-tile' + (live ? '' : ' is-soon'), href: live ? entryUrl(e) : null, style: e.accent ? `--tile:${e.accent}` : null, 'data-search': `${e.title} ${e.blurb} ${e.category} ${(e.badges || []).join(' ')}`.toLowerCase() },
    h('div', { class: 'a-tile-ic' }, icon(e.icon || 'ui/spark')),
    h('div', { class: 'a-tile-body' },
      h('strong', {}, e.title, ' ', ...(e.status === 'soon' ? [badge('Soon')] : []), ...(e.status === 'hidden' ? [badge('Hidden')] : []), ...(e.badges || []).map(badge)),
      h('small', {}, e.blurb || '')),
    live ? h('span', { class: 'a-tile-go' }, icon('ui/chevron')) : null);
}

function category(c) {
  const items = ENTRIES.filter(e => e.category === c.id && (showHidden || e.status !== 'hidden'));
  const liveCount = items.filter(e => e.status === 'live').length;
  const d = h('details', { class: 'a-fold', open: state.open[c.id], 'data-cat': c.id },
    h('summary', {},
      h('span', { class: 'a-tile-ic' }, icon(c.icon)),
      h('span', { class: 'a-fold-title' }, c.title, h('small', {}, c.blurb)),
      h('span', { class: 'a-fold-count', title: `${liveCount} live` }, String(liveCount)),
      h('span', { class: 'a-fold-chev' }, icon('ui/chevronDown'))),
    h('div', { class: 'a-fold-body' }, items.length ? items.map(tile) : h('div', { class: 'a-note' }, 'Nothing here yet.')));
  d.addEventListener('toggle', () => { if (!search.value.trim()) { state.open[c.id] = d.open; saved.set(state); } });
  return d;
}

const search = h('input', { class: 'a-input', type: 'search', placeholder: 'Search tools, info and guides', 'aria-label': 'Search', style: 'font-family:var(--font-b);font-weight:500' });
const cats = h('div', { class: 'a-stack' }, ...CATEGORIES.map(category));
search.addEventListener('input', () => {
  const q = search.value.trim().toLowerCase();
  cats.querySelectorAll('.a-fold').forEach(d => {
    let hits = 0;
    d.querySelectorAll('.a-tile').forEach(t => { const ok = !q || t.dataset.search.includes(q); t.hidden = !ok; hits += ok; });
    d.open = q ? hits > 0 : !!state.open[d.dataset.cat];
    d.hidden = !!q && !hits;
  });
});

const hero = h('section', { class: 'a-card a-card-accent', style: 'padding:22px' },
  h('div', { class: 'a-label', style: 'color:var(--accent-ink)' }, SITE.season),
  h('h1', { style: 'font-size:28px;margin:6px 0 6px' }, SITE.tagline),
  h('p', { style: 'margin:0;color:var(--muted)' }, SITE.intro));

document.getElementById('app').replaceChildren(
  header({ back: false }),
  h('main', { class: 'a-main a-stack' }, hero, search, cats),
  footer());
