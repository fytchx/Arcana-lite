// ============================================================
// Arcana page shell. Every page calls mountPage() (or mountMarkdownPage()).
// It reads the page's registry entry (by <body data-page="id">), then draws
// the shared header, page head, footer and per-page accent.
// Your page only has to fill the `body` element it returns.
// ============================================================
import { SITE, CATEGORIES, ENTRIES } from '../registry.js';
import { h, icon } from './ui.js';
import { renderMarkdown } from './markdown.js';

/** Absolute URL of the site root, works on GitHub Pages sub-paths and locally. */
export const ROOT = new URL('../', import.meta.url);
export const url = rel => new URL(rel, ROOT).href;
export const entryById = id => ENTRIES.find(e => e.id === id) || null;
export const entryUrl = e => (e && e.path ? url(e.path) : null);

let deferredInstallPrompt = null;
const isStandaloneApp = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.querySelectorAll('.a-install-btn').forEach(el => { el.hidden = isStandaloneApp(); });
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  document.querySelectorAll('.a-install-btn').forEach(el => { el.hidden = true; });
});

let activeOverlayClose = null;

/** Lightweight centered modal overlay. Closes on backdrop tap, Escape, or close button. */
export function openOverlay({ title, subtitle, content, triggerEl, label } = {}) {
  if (activeOverlayClose) activeOverlayClose();

  const prevOverflow = document.body.style.overflow;
  let closed = false;

  const close = () => {
    if (closed) return;
    closed = true;
    overlay.classList.remove('is-open');
    document.removeEventListener('keydown', onKey);
    document.body.style.overflow = prevOverflow;
    activeOverlayClose = null;
    const remove = () => overlay.remove();
    overlay.addEventListener('transitionend', remove, { once: true });
    setTimeout(remove, 200);
    if (triggerEl && typeof triggerEl.focus === 'function') triggerEl.focus();
  };

  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  };

  const closeBtn = h('button', {
    type: 'button',
    class: 'a-modal-close',
    'aria-label': 'Close window',
    onclick: close,
  }, icon('ui/close'));

  const modal = h('div', {
    class: 'a-modal',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-label': label || title || 'Details',
    onclick: (e) => e.stopPropagation(),
  },
    h('div', { class: 'a-modal-head' },
      h('div', { class: 'a-modal-titles' },
        title ? h('h2', {}, title) : null,
        subtitle ? h('p', {}, subtitle) : null),
      closeBtn),
    h('div', { class: 'a-modal-body' }, content));

  const overlay = h('div', {
    class: 'a-overlay',
    onclick: (e) => { if (e.target === overlay) close(); },
  }, modal);

  document.body.append(overlay);
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', onKey);
  activeOverlayClose = close;

  requestAnimationFrame(() => {
    overlay.classList.add('is-open');
    closeBtn.focus();
  });

  return close;
}

function installBtn() {
  const btn = h('button', {
    type: 'button',
    class: 'a-icon-btn a-install-btn',
    title: 'Install Arcana',
    'aria-label': 'Install Arcana',
    hidden: isStandaloneApp(),
    onclick: async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice.catch(() => null);
        if (choice?.outcome === 'accepted') btn.hidden = true;
        deferredInstallPrompt = null;
      } else {
        openOverlay({
          title: 'Install Arcana',
          subtitle: 'Keep Arcana one tap away on your home screen.',
          triggerEl: btn,
          content: h('div', { class: 'a-modal-steps' },
            h('p', {}, 'Open your browser menu (Share on Safari, or ⋮ on Chrome/Edge) and choose ', h('strong', {}, 'Add to Home Screen'), ' or ', h('strong', {}, 'Install app'), '.'),
            h('p', { class: 'a-modal-hint' }, 'Tap anywhere outside this window to close.')),
        });
      }
    },
  }, icon('ui/download'));
  return btn;
}

function header({ back = true } = {}) {
  const infoEntry = entryById('data-sources');
  const infoHref = infoEntry ? entryUrl(infoEntry) : url('info/data-sources/');
  return h('header', { class: 'a-top' },
    h('div', { class: 'a-top-in' },
      h('a', { class: 'a-brand', href: url('./') },
        h('img', { src: url('assets/arcana-logo.webp'), alt: '' }),
        h('span', {}, SITE.name.toUpperCase())),
      h('div', { class: 'a-top-spacer' }),
      back
        ? h('a', { class: 'a-back', href: url('./') }, icon('ui/back'), 'Home')
        : h('div', { class: 'a-top-actions' },
            installBtn(),
            h('a', {
              class: 'a-icon-btn',
              href: infoHref,
              title: infoEntry?.title || 'About Arcana',
              'aria-label': infoEntry?.title || 'About Arcana',
            }, icon('ui/info')))));
}
const footer = () => h('footer', { class: 'a-foot' }, `${SITE.name} · ${SITE.season} · ${SITE.footer}`);

export function badge(text) {
  const t = String(text).toLowerCase();
  const kind = t.includes('estimat') ? 'est' : t.includes('verified') || t.includes('config') ? 'ok' : t.includes('soon') ? 'soon' : t.includes('stale') ? 'stale' : '';
  return h('span', { class: 'a-badge ' + kind }, text);
}

function applyAccent(entry) {
  if (!entry?.accent) return;
  document.documentElement.style.setProperty('--accent', entry.accent);
  document.documentElement.style.setProperty('--accent-ink', `color-mix(in srgb, ${entry.accent} 60%, #fff)`);
}
function setMeta(title, desc) {
  document.title = title ? `${title} · ${SITE.name}` : `${SITE.name} · ${SITE.tagline}`;
  const add = (tag, attrs) => document.head.append(h(tag, attrs));
  if (!document.querySelector('meta[name=viewport]')) add('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' });
  add('meta', { name: 'description', content: desc || SITE.intro });
  add('meta', { name: 'theme-color', content: '#0C0A14' });
  add('link', { rel: 'icon', href: url('assets/arcana-app-192.png') });
}

/**
 * Draws the shell and returns { entry, body, root }.
 * options.head = false  → skip the icon/title block (for fully custom pages)
 */
export function mountPage(options = {}) {
  const id = document.body.dataset.page;
  const entry = entryById(id) || { id, title: options.title || id, blurb: options.blurb || '', icon: 'ui/info', category: '' };
  const category = CATEGORIES.find(c => c.id === entry.category);
  applyAccent(entry);
  setMeta(entry.title, entry.blurb);
  const body = h('div', { class: 'a-stack', id: 'page-body' });
  const head = options.head === false ? null : h('div', { class: 'a-head' },
    h('div', { class: 'a-head-ic' }, icon(entry.icon)),
    h('div', {},
      category ? h('div', { class: 'a-crumb' }, category.title) : null,
      h('h1', {}, entry.title),
      entry.blurb ? h('p', {}, entry.blurb) : null,
      entry.badges?.length ? h('div', { class: 'a-chips', style: 'margin-top:6px' }, ...entry.badges.map(badge)) : null));
  const main = h('main', { class: 'a-main' }, head, body);
  const mount = document.getElementById('app') || document.body;
  mount.replaceChildren(header(options), main, footer());
  return { entry, body, root: main };
}

/** For guides and info pages: renders ./content.md (or options.src) with a chapter picker. */
export async function mountMarkdownPage(options = {}) {
  const page = mountPage(options);
  const src = options.src || 'content.md';
  try {
    const res = await fetch(src, { cache: 'no-cache' });
    if (!res.ok) throw new Error(res.status);
    const { node, headings } = renderMarkdown(await res.text(), { linkFor: wikiLink });
    if (headings.length > 2 && options.toc !== false) page.body.append(chapterPicker(headings));
    page.body.append(node);
  } catch (e) {
    page.body.append(h('div', { class: 'a-note bad' }, `Couldn't load ${src}. If you opened this file directly, run a local server (see README).`));
  }
  return page;
}

function chapterPicker(headings) {
  const sel = h('select', { class: 'a-select', 'aria-label': 'Jump to section' },
    h('option', { value: '' }, `Jump to section (${headings.length})`),
    ...headings.map(x => h('option', { value: x.id }, x.text)));
  sel.addEventListener('change', () => { if (sel.value) document.getElementById(sel.value)?.scrollIntoView({ behavior: 'smooth' }); sel.value = ''; });
  return h('div', { class: 'a-toc' }, sel);
}

/** Resolves [[page-id]] and [[tool:id]] links in Markdown to registry pages. */
function wikiLink(target) {
  const id = target.replace(/^(tool|guide|info):/, '');
  const e = entryById(id);
  return e && e.status !== 'soon' ? entryUrl(e) : null;
}

export { SITE, CATEGORIES, ENTRIES, header, footer };
