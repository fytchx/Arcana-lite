// ============================================================
// ITEM CODEX — search a base item and see every tier, name, implicit and awakening value.
// Data: data/items-codex-s3.json, built from IdleArc's public game config
// (scripts/build-item-codex.mjs). Math: ./engine.js.
// ============================================================
import { mountPage } from '../../core/shell.js';
import { h, chips, selectField, numberField, fold, table, note, stat, sessionStore } from '../../core/ui.js';
import {
  CLASS_NAMES, SLOT_LABELS, statLabel, formatStat, implicitValue, awakenUnmodelled, variantFor, searchText,
} from './engine.js';

const { body } = mountPage();
const IMG = new URL('../../assets/game/idlearc/images/items/', import.meta.url).href;
const imgUrl = file => (file ? IMG + file : null);

const res = await fetch(new URL('../../data/items-codex-s3.json', import.meta.url));
const codex = await res.json();
const items = codex.items.map(it => ({ ...it, _q: searchText(it) }));
const TIER_IDS = Object.keys(codex.tiers).map(Number).sort((a, b) => a - b);
const TOP_TIER = TIER_IDS[TIER_IDS.length - 1];
const MAX_AWAKEN = 30;

const saved = sessionStore('item-codex');
const state = saved.get({ q: '', slot: 'all', cls: 'any', tier: TOP_TIER, level: 0, awaken: 0 });
let selectedId = Number(new URLSearchParams(location.hash.slice(1)).get('item')) || null;

// ---------- list view ----------
const searchInput = h('input', {
  class: 'a-input', type: 'search', placeholder: 'Search any item, tier name or stat…', value: state.q,
  'aria-label': 'Search items', autocomplete: 'off',
});
searchInput.addEventListener('input', () => { state.q = searchInput.value; persist(); drawList(); });

const slotOrder = ['all', 'main_hand', 'off_hand', 'head', 'chest', 'hands', 'feet', 'belt', 'amulet', 'ring', 'torch'];
const slotChips = chips(slotOrder.map(s => ({ value: s, label: s === 'all' ? 'All' : SLOT_LABELS[s] })), {
  value: state.slot, onPick: v => { state.slot = v; slotChips.set(v); persist(); drawList(); },
});
const classSelect = selectField({
  label: 'Class',
  options: [{ value: 'any', label: 'Any class' }, ...Object.entries(CLASS_NAMES).map(([id, n]) => ({ value: id, label: n }))],
  value: state.cls,
  onChange: v => { state.cls = v; persist(); drawList(); },
});

const countEl = h('div', { class: 'ic-count', 'aria-live': 'polite' });
const listEl = h('div', { class: 'ic-grid' });
const listView = h('div', { class: 'a-stack' },
  h('section', { class: 'a-card a-stack' }, searchInput, slotChips.el, classSelect.el),
  countEl, listEl);

function matches(it) {
  if (state.slot !== 'all' && it.slot !== state.slot) return false;
  if (state.cls !== 'any' && it.classes && !it.classes.includes(Number(state.cls))) return false;
  const words = state.q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return words.every(w => it._q.includes(w));
}

function classText(it) {
  return it.classes ? it.classes.map(c => CLASS_NAMES[c]).join(', ') : 'All classes';
}

function drawList() {
  const shown = items.filter(matches);
  countEl.textContent = `${shown.length} of ${items.length} base items`;
  listEl.replaceChildren(...shown.map(it => {
    const top = variantFor(it, TOP_TIER);
    const q = state.q.toLowerCase().trim();
    const alias = q ? [...Object.values(it.tierNames), ...Object.values(it.awakenNames)].find(v => v.name.toLowerCase().includes(q) && v.name !== it.name) : null;
    return h('button', { class: 'ic-item', type: 'button', onclick: () => select(it.id) },
      h('img', { src: imgUrl(top.image || it.image), alt: '', loading: 'lazy' }),
      h('span', { class: 'ic-item-text' },
        h('strong', {}, it.name),
        h('small', {}, `${SLOT_LABELS[it.slot]} · ${statLabel(it.implicit.stat)}`),
        h('small', {}, alias ? `Includes ${alias.name}` : classText(it))));
  }));
  if (!shown.length) listEl.append(note('No base item matches. Try a tier name like "Gilded" or a stat like "block".'));
}

// ---------- detail view ----------
const detailView = h('div', { class: 'a-stack' });

function select(id) {
  selectedId = id;
  history.replaceState(null, '', id ? `#item=${id}` : location.pathname + location.search);
  render();
  window.scrollTo({ top: 0 });
}

function tierRows(it) {
  return TIER_IDS.map(t => {
    const r = it.implicit.byTier[String(t)];
    const s = it.secondary?.byTier?.[String(t)];
    const v = variantFor(it, t);
    return {
      tier: codex.tiers[t].name,
      name: v.name,
      implicit: r ? `${formatStat(it.implicit.stat, r.min)} → ${formatStat(it.implicit.stat, r.max)}` : '—',
      secondary: s ? (s.min === s.max ? formatStat(it.secondary.stat, s.min) : `${formatStat(it.secondary.stat, s.min)} → ${formatStat(it.secondary.stat, s.max)}`) : '—',
      slots: r?.affix_slots ?? codex.tiers[t].affixSlots,
    };
  });
}

function awakenRows(it) {
  const t = codex.tiers[TOP_TIER];
  return [1, 5, 10, 15, 20, 25, 30].map(a => ({
    rank: `A${a}`,
    at0: formatStat(it.implicit.stat, implicitValue(it.implicit.byTier, codex.tiers, TOP_TIER, 0, a)),
    atMax: formatStat(it.implicit.stat, implicitValue(it.implicit.byTier, codex.tiers, TOP_TIER, t.maxLevel, a)),
  }));
}

function drawDetail() {
  const it = items.find(x => x.id === selectedId);
  if (!it) { selectedId = null; return render(); }
  const tierInfo = codex.tiers[state.tier];
  state.level = Math.min(state.level, tierInfo.maxLevel);
  const awaken = state.tier === TOP_TIER ? state.awaken : 0;
  const v = variantFor(it, state.tier, awaken);

  const tierChips = chips(TIER_IDS.map(t => ({ value: t, label: codex.tiers[t].name })), {
    value: state.tier, onPick: t => { state.tier = t; persist(); drawDetail(); },
  });
  const levelField = numberField({ label: `Forge level (0–${tierInfo.maxLevel})`, value: state.level, min: 0, max: tierInfo.maxLevel,
    onInput: n => { state.level = Math.max(0, Math.min(tierInfo.maxLevel, Math.round(n))); persist(); drawResult(); } });
  const awakenField = numberField({ label: `Awakening rank (0–${MAX_AWAKEN})`, value: state.awaken, min: 0, max: MAX_AWAKEN,
    onInput: n => { state.awaken = Math.max(0, Math.min(MAX_AWAKEN, Math.round(n))); persist(); drawResult(); } });

  const resultEl = h('div', { class: 'a-card a-card-accent', 'aria-live': 'polite' });
  function drawResult() {
    const aw = state.tier === TOP_TIER ? state.awaken : 0;
    const vv = variantFor(it, state.tier, aw);
    const val = implicitValue(it.implicit.byTier, codex.tiers, state.tier, state.level, aw);
    const sec = it.secondary ? implicitValue(it.secondary.byTier, codex.tiers, state.tier, state.level, aw) : null;
    const um = aw > 0 && awakenUnmodelled(it.implicit.stat, codex);
    resultEl.replaceChildren(
      h('div', { class: 'ic-result-head' },
        h('img', { src: imgUrl(vv.image || it.image), alt: '' }),
        h('div', {},
          h('div', { class: 'a-label' }, `${codex.tiers[state.tier].name}${aw ? ` A${aw}` : ''} +${state.level}`),
          h('strong', { class: 'ic-result-name' }, vv.name))),
      h('div', { class: 'a-big' }, um ? '—' : formatStat(it.implicit.stat, val)),
      h('div', { class: 'a-label' }, statLabel(it.implicit.stat) + (um ? ' · awakened growth for this stat is not modelled yet' : '')),
      it.secondary ? h('div', { class: 'a-row', style: 'margin-top:10px' },
        stat(statLabel(it.secondary.stat) + (aw ? ' (estimate)' : ''), formatStat(it.secondary.stat, sec))) : null,
      it.inherent.length ? h('div', { class: 'ic-inherent' }, ...it.inherent.map(x => h('span', {}, x.text))) : null,
    );
  }
  drawResult();

  detailView.replaceChildren(
    h('button', { class: 'a-btn ic-back', type: 'button', onclick: () => select(null) }, '← All items'),
    h('section', { class: 'a-card ic-head' },
      h('img', { src: imgUrl(v.image || it.image), alt: '' }),
      h('div', {},
        h('h2', {}, it.name),
        h('div', { class: 'ic-tags' },
          h('span', {}, SLOT_LABELS[it.slot]),
          h('span', {}, classText(it)),
          it.twoHanded ? h('span', {}, 'Two-handed') : null,
          it.damageLabel ? h('span', {}, it.damageLabel) : null),
        h('p', { class: 'ic-sub' }, `Implicit: ${statLabel(it.implicit.stat)}${it.secondary ? ` · Second: ${statLabel(it.secondary.stat)}` : ''}`),
        it.minMonsterLevel ? h('p', { class: 'ic-sub' }, `Drops from monster level ${it.minMonsterLevel}`) : null,
        it.dropNote ? h('p', { class: 'ic-sub' }, it.dropNote) : null)),
    h('section', { class: 'a-card a-stack' },
      h('div', { class: 'a-label' }, 'Check a value'),
      tierChips.el,
      h('div', { class: 'ic-fields' }, levelField.el, state.tier === TOP_TIER ? awakenField.el : null)),
    resultEl,
    h('section', { class: 'a-card a-stack' },
      h('div', { class: 'a-label' }, 'Every tier (+0 → max level)'),
      table([
        { key: 'tier', label: 'Tier' }, { key: 'name', label: 'Name' },
        { key: 'implicit', label: statLabel(it.implicit.stat) },
        ...(it.secondary ? [{ key: 'secondary', label: statLabel(it.secondary.stat) }] : []),
        { key: 'slots', label: 'Affixes', num: true },
      ], tierRows(it))),
    h('section', { class: 'a-card a-stack' },
      h('div', { class: 'a-label' }, `Awakened ${codex.tiers[TOP_TIER].name}${Object.values(it.awakenNames)[0] ? ` · ${Object.values(it.awakenNames)[0].name}` : ''}`),
      awakenUnmodelled(it.implicit.stat, codex)
        ? note('This stat grows by a flat amount per awakened level instead of the usual rule, so awakened values are not shown yet.')
        : table([{ key: 'rank', label: 'Rank' }, { key: 'at0', label: '+0', num: true }, { key: 'atMax', label: `+${codex.tiers[TOP_TIER].maxLevel}`, num: true }], awakenRows(it))),
    fold('How values are worked out', h('div', { class: 'a-stack' },
      note(h('span', {}, 'Value = (tier min + (tier max − tier min) × (rank × max level + level) ÷ max level) × (1 + 0.12 × rank). Each awakening rank adds another full run of levels and +12% to the whole value.')),
      note(`Source: IdleArc public game config, version ${codex.configVersion}, read ${codex.readAt}. Checked against in-game forge values for Claws, Rusty Dagger and Wooden Shield, including Infernal A20.`),
      note('An item shows the value of your forge track for its slot, not its own drop level. Secondary stats on awakened gear are an estimate.')),
      { note: 'Formula and source' }),
  );
}

function render() {
  body.replaceChildren(selectedId ? detailView : listView);
  if (selectedId) drawDetail(); else drawList();
}
function persist() { saved.set(state); }

window.addEventListener('hashchange', () => {
  selectedId = Number(new URLSearchParams(location.hash.slice(1)).get('item')) || null;
  render();
});
render();
