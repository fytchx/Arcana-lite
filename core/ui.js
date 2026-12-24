// ============================================================
// Small UI kit shared by every page. No framework, no build step.
// ============================================================

/** Element builder: h('div', {class:'x', onclick: fn}, 'text', child, [more]) */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}

const ICON_ROOT = new URL('../assets/icons/', import.meta.url);
/** Recolorable icon from assets/icons: icon('ui/book') */
export const icon = name => h('span', { class: 'a-ic', 'aria-hidden': 'true', style: `--ic:url("${new URL(name + '.svg', ICON_ROOT).href}")` });

/** Number field. onInput gets the parsed number. */
export function numberField({ label, value = 0, min, max, step = 1, onInput, id }) {
  const input = h('input', { class: 'a-input', type: 'number', inputmode: 'numeric', value, min, max, step, id });
  input.addEventListener('input', () => { const n = Number(input.value); if (input.value !== '' && Number.isFinite(n)) onInput?.(n); });
  input.addEventListener('blur', () => { const n = clamp(Number(input.value), min ?? -Infinity, max ?? Infinity); if (Number.isFinite(n)) { input.value = n; onInput?.(n); } });
  return { el: h('label', { class: 'a-field' }, h('span', {}, label), input), input };
}

/** Select field. options: [{value, label, disabled}] */
export function selectField({ label, options, value, onChange }) {
  const select = h('select', { class: 'a-select' }, ...options.map(o => h('option', { value: o.value, selected: o.value === value, disabled: o.disabled }, o.label)));
  select.addEventListener('change', () => onChange?.(select.value));
  return { el: h('label', { class: 'a-field' }, h('span', {}, label), select), select };
}

/** Row of toggle chips. items: [{value,label}] */
export function chips(items, { value, onPick } = {}) {
  const wrap = h('div', { class: 'a-chips' });
  const draw = v => wrap.replaceChildren(...items.map(it => h('button', { class: 'a-btn', type: 'button', 'aria-pressed': String(it.value === v), onclick: () => { onPick?.(it.value); } }, it.label)));
  draw(value);
  return { el: wrap, set: draw };
}

/** Collapsible section. */
export const fold = (title, body, { open = false, note } = {}) =>
  h('details', { class: 'a-fold', open }, h('summary', {}, h('span', { class: 'a-fold-title' }, title, note ? h('small', {}, note) : null), icon('ui/chevronDown')), h('div', { class: 'a-fold-body' }, body));

/** Simple table. columns: [{key,label,num}] rows: [{...}] */
export function table(columns, rows, { caption } = {}) {
  return h('div', { class: 'a-table-wrap' }, h('table', { class: 'a-table' },
    caption ? h('caption', {}, caption) : null,
    h('thead', {}, h('tr', {}, ...columns.map(c => h('th', { class: c.num ? 'num' : null }, c.label)))),
    h('tbody', {}, ...rows.map(r => h('tr', {}, ...columns.map(c => h('td', { class: c.num ? 'num' : null }, r[c.key] ?? '')))))));
}

export const stat = (label, value) => h('div', { class: 'a-stat' }, h('small', {}, label), h('strong', {}, value));
export const note = (content, kind = '') => h('div', { class: 'a-note ' + kind }, content);

// ---------- numbers ----------
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
export const fmt = n => Math.round(n).toLocaleString('en-US');
/** IdleArc-style short numbers: 1.2K, 3.4M, 5.6B, 7.8T, 9.1qa, qi, sx... */
const UNITS = ['', 'K', 'M', 'B', 'T', 'qa', 'qi', 'sx', 'sp', 'oc', 'no', 'dc'];
export function short(n, digits = 2) {
  if (!Number.isFinite(n)) return '—';
  const sign = n < 0 ? '-' : ''; n = Math.abs(n);
  if (n < 1000) return sign + fmt(n);
  const i = Math.min(UNITS.length - 1, Math.floor(Math.log10(n) / 3));
  return sign + (n / 1000 ** i).toFixed(digits).replace(/\.?0+$/, '') + UNITS[i];
}

/** sessionStore('x'): like store(), but kept only for this tab. Survives a refresh,
 * cleared when the tab or window closes. */
export function sessionStore(key) {
  const k = 'arcana:' + key;
  return {
    get(defaults = {}) { try { return { ...defaults, ...JSON.parse(sessionStorage.getItem(k) || '{}') }; } catch { return { ...defaults }; } },
    set(v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
    clear() { try { sessionStorage.removeItem(k); } catch {} },
  };
}

// ---------- per-page saved state ----------
/** store('ml-xp').get(defaults) / .set(obj) — saved in this browser only. */
export function store(key) {
  const k = 'arcana:' + key;
  return {
    get(defaults = {}) { try { return { ...defaults, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return { ...defaults }; } },
    set(v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
    clear() { try { localStorage.removeItem(k); } catch {} },
  };
}

/** Load a JSON file from the site's data/ folder: await data('upgrade-costs.json') */
export async function data(file) {
  const res = await fetch(new URL('../data/' + file, import.meta.url));
  if (!res.ok) throw new Error('Missing data file: ' + file);
  return res.json();
}
