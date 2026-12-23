// ============================================================
// TOOL TEMPLATE — copy this folder (or run scripts/new-page.mjs) to start a tool.
// The shell draws the header, title, icon and footer from registry.js.
// You build inside `body`. Everything below is an example you can delete.
// ============================================================
import { mountPage } from '../../core/shell.js';
import { h, numberField, chips, stat, note, fold, table, short, store } from '../../core/ui.js';

const { body } = mountPage();
const saved = store('tool-template');          // remembers inputs in this browser
const state = saved.get({ amount: 100, mult: 2 });

// --- Inputs ---
const amount = numberField({ label: 'Amount', value: state.amount, min: 0, onInput: v => update({ amount: v }) });
const mult = chips([{ value: 1, label: '×1' }, { value: 2, label: '×2' }, { value: 5, label: '×5' }], { value: state.mult, onPick: v => update({ mult: v }) });

// --- Result area ---
const result = h('div', { class: 'a-card a-card-accent', 'aria-live': 'polite' });

body.append(
  h('section', { class: 'a-card a-stack' }, amount.el, h('div', { class: 'a-field' }, h('span', {}, 'Multiplier'), mult.el)),
  result,
  fold('How it works', note('Replace this with the formula and its source. Label estimates clearly.'), { note: 'Formula and sources' }),
);

function update(patch = {}) {
  Object.assign(state, patch);
  saved.set(state);
  mult.set(state.mult);
  const total = state.amount * state.mult;
  result.replaceChildren(
    h('div', { class: 'a-label' }, 'Result'),
    h('div', { class: 'a-big' }, short(total)),
    h('div', { class: 'a-row', style: 'margin-top:12px' }, stat('Amount', short(state.amount)), stat('Multiplier', '×' + state.mult)),
    h('div', { style: 'margin-top:12px' }, table(
      [{ key: 'step', label: 'Step' }, { key: 'value', label: 'Value', num: true }],
      [1, 2, 3].map(n => ({ step: 'Step ' + n, value: short(state.amount * n) })))),
  );
}
update();
