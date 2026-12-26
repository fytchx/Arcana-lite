// ============================================================
// PET CALCULATOR — Essence to grow a pet, mutation and Instinct scaling, and costs.
// Data: data/pet-growth-s3.json (game config pet_growth), built by scripts/build-pet-growth.mjs.
// Math: ./engine.js
// ============================================================
import { mountPage } from '../../core/shell.js';
import { h, chips, selectField, numberField, fold, table, note, stat, sessionStore } from '../../core/ui.js';
import {
  RARITY_LABELS, cycleCost, stepCost, rankLabel, startRank, essencePlan, mutationList, mutationValue,
  instinctValue, reshapeCost, tradeCost, boostAverages, fmtNum,
} from './engine.js';

const { body } = mountPage();
const res = await fetch(new URL('../../data/pet-growth-s3.json', import.meta.url));
const d = await res.json();
const MUTATIONS = mutationList(d);
const MAX_RANK = 30;

const saved = sessionStore('pet-calculator');
const state = saved.get({
  view: 'essence', rarity: 3, stars: 0, steps: 0, tRarity: 5, tStars: 0,
  mutation: 'attack_damage', mRank: 1, units: 4, instinct: 'one_blood', iRank: 5,
});
const persist = () => saved.set(state);
const view = h('div', { class: 'a-stack' });

const tabs = chips([
  { value: 'essence', label: 'Essence' },
  { value: 'mutations', label: 'Mutations' },
  { value: 'costs', label: 'Costs & odds' },
], { value: state.view, onPick: v => { state.view = v; tabs.set(v); persist(); draw(); } });

body.append(h('section', { class: 'a-card' }, tabs.el), view);

const rarityOptions = RARITY_LABELS.map((l, i) => ({ value: String(i + 1), label: l }));
const rankOf = (rarity, stars) => rarity + (rarity === 5 ? stars : 0);

function rarityPicker(label, rKey, sKey) {
  const wrap = h('div', { class: 'pc-pick' });
  const sel = selectField({ label, options: rarityOptions, value: String(state[rKey]), onChange: v => { state[rKey] = Number(v); persist(); draw(); } });
  wrap.append(sel.el);
  if (state[rKey] === 5) {
    wrap.append(numberField({ label: 'Stars', value: state[sKey], min: 0, max: MAX_RANK - 5,
      onInput: n => { state[sKey] = Math.max(0, Math.min(MAX_RANK - 5, Math.round(n))); persist(); drawResultOnly(); } }).el);
  }
  return wrap;
}

let drawResultOnly = () => {};

// ---------- Essence ----------
function drawEssence() {
  const result = h('div', { class: 'a-stack' });
  drawResultOnly = () => {
    const R = rankOf(state.rarity, state.stars);
    const T = rankOf(state.tRarity, state.tStars);
    if (T <= R) {
      result.replaceChildren(note('Pick a target above the current rank.'));
      return;
    }
    const plan = essencePlan(d, R, state.steps, T);
    result.replaceChildren(
      h('div', { class: 'a-card a-card-accent' },
        h('div', { class: 'a-label' }, `${rankLabel(R)}${state.steps ? ` (${state.steps}/5 steps)` : ''} → ${rankLabel(T)}`),
        h('div', { class: 'a-big' }, `${fmtNum(plan.total)} Essence`),
        h('div', { class: 'a-row', style: 'margin-top:10px' },
          stat('Rebirths', String(plan.rebirths)),
          stat('Steps', String(plan.rows.reduce((s, r) => s + r.steps, 0))),
          stat('New mutations start at', 'rank ' + startRank(T)))),
      h('section', { class: 'a-card a-stack' },
        h('div', { class: 'a-label' }, 'Each rank'),
        table([
          { key: 'label', label: 'Rank' },
          { key: 'step', label: 'Per step', num: true },
          { key: 'steps', label: 'Steps', num: true },
          { key: 'cost', label: 'Essence', num: true },
          { key: 'total', label: 'Running', num: true },
        ], plan.rows.map(r => ({ ...r, step: fmtNum(r.step), cost: fmtNum(r.cost), total: fmtNum(r.total) })))),
    );
  };
  view.replaceChildren(
    h('section', { class: 'a-card a-stack' },
      h('div', { class: 'a-label' }, 'Now'),
      h('div', { class: 'pc-fields' }, rarityPicker('Rarity', 'rarity', 'stars'),
        numberField({ label: 'Steps done (0–4)', value: state.steps, min: 0, max: 4,
          onInput: n => { state.steps = Math.max(0, Math.min(4, Math.round(n))); persist(); drawResultOnly(); } }).el),
      h('div', { class: 'a-label' }, 'Target'),
      h('div', { class: 'pc-fields' }, rarityPicker('Rarity', 'tRarity', 'tStars'))),
    result,
    fold('How Essence works', h('div', { class: 'a-stack' },
      note('Pet rank = rarity (Common 1 to Legendary 5) plus Stars. Each rank is a cycle of 5 equal steps; the 5th step is a Rebirth that raises the rarity, or adds a Star on a Legendary.'),
      note('Cycle cost doubles roughly every 2 ranks up to Legendary 5★ (1,922), then adds only 38 per rank. Each step rounds up, so a cycle can cost up to 4 more than its listed cost.'),
      note(`Releasing a pet returns ${Object.entries(d.essence.releaseYield).map(([k, v]) => `${v} (${k})`).join(', ')} for the rarity it entered Evolutions with, plus ${Math.round(d.essence.refundOfFed * 100)}% of the Essence you fed it.`),
      note('Every step gives a draft (a new mutation until the pet has 5, then a Boost). New mutations start at rank (pet rank + 1) ÷ 2, rounded down.')),
      { note: 'Rules from the game config' }),
  );
  drawResultOnly();
}

// ---------- Mutations ----------
function drawMutations() {
  const groups = [...new Set(MUTATIONS.map(m => m.group))];
  const select = h('select', { class: 'a-select', 'aria-label': 'Mutation' },
    ...groups.map(g => h('optgroup', { label: g }, ...MUTATIONS.filter(m => m.group === g).map(m =>
      h('option', { value: m.id, selected: m.id === state.mutation }, m.label)))));
  select.addEventListener('change', () => { state.mutation = select.value; persist(); draw(); });
  const m = MUTATIONS.find(x => x.id === state.mutation) || MUTATIONS[0];
  const out = h('div', { class: 'a-card a-card-accent', 'aria-live': 'polite' });
  const unitsLabel = m.counts === 'kin' ? 'Team pets of its element (counting itself)' : 'Different elements on the team';
  const drawOut = () => {
    const parts = mutationValue(d, m, state.mRank);
    const mult = m.kind === 'bond' ? state.units : 1;
    out.replaceChildren(
      h('div', { class: 'a-label' }, `${m.label} · rank ${state.mRank}`),
      ...parts.map(p => h('div', { class: 'pc-val' }, h('strong', {}, `+${fmtNum(p.value * mult)}%`), h('span', {}, ` ${p.label}`))),
      m.kind === 'bond' ? h('small', { class: 'pc-sub' }, `+${fmtNum(parts[0].value)}% for each of ${state.units}`) : null,
      m.kind === 'signature' ? h('small', { class: 'pc-sub' }, `Each half is ${Math.round(d.signatureShare * 100)}% of the stat's base, growing at that stat's rate. Twin Soul doubles it.`) : null);
  };
  const ranks = [1, 2, 3, 5, 8, 10, 15, 20, 25, 30];
  view.replaceChildren(
    h('section', { class: 'a-card a-stack' },
      h('label', { class: 'a-field' }, h('span', {}, 'Mutation'), select),
      h('div', { class: 'pc-fields' },
        numberField({ label: `Mutation rank (1–${MAX_RANK})`, value: state.mRank, min: 1, max: MAX_RANK,
          onInput: n => { state.mRank = Math.max(1, Math.min(MAX_RANK, Math.round(n))); persist(); drawOut(); } }).el,
        m.kind === 'bond' ? numberField({ label: unitsLabel, value: state.units, min: 1, max: 4,
          onInput: n => { state.units = Math.max(1, Math.min(4, Math.round(n))); persist(); drawOut(); } }).el : null)),
    out,
    h('section', { class: 'a-card a-stack' },
      h('div', { class: 'a-label' }, m.kind === 'bond' ? 'By rank (per pet or element)' : 'By rank'),
      table([{ key: 'rank', label: 'Rank', num: true }, ...m.parts.map((p, i) => ({ key: 'p' + i, label: p.label, num: true }))],
        ranks.map(r => Object.assign({ rank: r }, ...mutationValue(d, m, r).map((p, i) => ({ ['p' + i]: `+${fmtNum(p.value)}%` })))))),
    drawInstinct(),
    fold('How mutations scale', h('div', { class: 'a-stack' },
      note('Value = base × (1 + growth per rank × steps). Ranks 1 to 10 add a full step each; from rank 11 each rank adds half a step. Example: Attack damage is 5% at rank 1, 50% at rank 10 and 75% at rank 20.'),
      note('On the pet, values are then multiplied by its Quality (×1.1 or ×1.2), by Specialist (×1.2 on every mutation) and, for its Signature, by Twin Soul (×2). Checked against 290+ live values.'),
      note(`A Boost adds ranks to one mutation: Bronze +1, Silver +2, Gold +3, Prismatic +5. A team counts each mutation from at most ${d.teamCap} pets.`)),
      { note: 'Rules from the game config' }),
  );
  drawOut();
}

function drawInstinct() {
  const list = d.instincts;
  const sel = selectField({ label: 'Instinct', options: list.map(i => ({ value: i.key, label: i.label })), value: state.instinct,
    onChange: v => { state.instinct = v; persist(); draw(); } });
  const inst = list.find(i => i.key === state.instinct) || list[0];
  const out = h('div', { class: 'pc-inst', 'aria-live': 'polite' });
  const drawOut = () => {
    const R = state.iRank;
    let text;
    if (inst.effect.type === 'nature_stat') {
      const v = instinctValue(d, inst, R);
      text = v === null ? 'Instincts only work on a Legendary pet.' : `+${fmtNum(v)}% to the pet's Nature stat at ${rankLabel(R)}`;
    } else if (inst.effect.type === 'signature_multiplier') text = `×${inst.effect.multiplier} to this pet's Signature`;
    else text = `×${inst.effect.multiplier} to all of this pet's mutations`;
    out.replaceChildren(h('strong', {}, text), h('small', { class: 'pc-sub' }, `When: ${inst.condition}`));
  };
  const box = h('section', { class: 'a-card a-stack' },
    h('div', { class: 'a-label' }, 'Instinct'),
    h('div', { class: 'pc-fields' }, sel.el,
      inst.effect.type === 'nature_stat' ? numberField({ label: 'Pet rank (5 = Legendary)', value: state.iRank, min: 5, max: MAX_RANK,
        onInput: n => { state.iRank = Math.max(5, Math.min(MAX_RANK, Math.round(n))); persist(); drawOut(); } }).el : null),
    out,
    h('small', { class: 'pc-sub' }, 'Nature-stat Instincts grow with Stars. A Lucky pet splits it half to Gold gain, half to Experience gain.'));
  drawOut();
  return box;
}

// ---------- Costs & odds ----------
function drawCosts() {
  const avg = boostAverages(d);
  const totalW = d.boostSizes.reduce((s, b) => s + b.weight, 0);
  const rebirthW = d.boostSizes.filter(b => b.key !== 'bronze').reduce((s, b) => s + b.weight, 0);
  const rows = [];
  for (let R = 1; R <= 20; R++) rows.push({ rank: rankLabel(R), cycle: fmtNum(cycleCost(d, R)), step: fmtNum(stepCost(d, R)), reshape: fmtNum(reshapeCost(d, R)), start: String(startRank(R)) });
  view.replaceChildren(
    h('section', { class: 'a-card a-stack' },
      h('div', { class: 'a-label' }, 'Boost sizes'),
      table([{ key: 'size', label: 'Size' }, { key: 'ranks', label: 'Ranks', num: true }, { key: 'odds', label: 'Odds', num: true }, { key: 'reb', label: 'Rebirth draft', num: true }],
        d.boostSizes.map(b => ({ size: b.label, ranks: '+' + b.ranks, odds: `${fmtNum(b.weight / totalW * 100)}%`, reb: b.key === 'bronze' ? '—' : `${fmtNum(b.weight / rebirthW * 100)}%` }))),
      h('small', { class: 'pc-sub' }, `Average +${fmtNum(avg.normal)} ranks per Boost option (+${fmtNum(avg.rebirth)} in a Rebirth draft). Every ${d.boostPityEvery}th draft guarantees Gold or better. ${d.mutateChancePct}% of drafts turn the third option into a Mutate offer.`)),
    h('section', { class: 'a-card a-stack' },
      h('div', { class: 'a-label' }, 'Cost by pet rank'),
      table([{ key: 'rank', label: 'Rank' }, { key: 'cycle', label: 'Cycle', num: true }, { key: 'step', label: 'Step', num: true }, { key: 'reshape', label: 'Reshape', num: true }, { key: 'start', label: 'New mut. rank', num: true }], rows),
      h('small', { class: 'pc-sub' }, `Reshape costs a tenth of the cycle (or 1 token). Trade places costs ${Math.round(d.tools.tradeShare * 100)}% of the higher pet's cycle, e.g. ${fmtNum(tradeCost(d, 10, 6))} for Legendary 5★ with Legendary 1★. Swap back costs ${d.tools.swapBackShards} shards. Draft rerolls cost ${d.rerollShardCosts.join(', ')} shards.`)),
    note(`Source: IdleArc public game config, version ${d.configVersion}, pet data v${d.dataVersion}, read ${d.readAt}.`),
  );
}

function draw() {
  if (state.view === 'mutations') drawMutations();
  else if (state.view === 'costs') drawCosts();
  else drawEssence();
}
draw();
