// Monster Level XP planner. The math lives in engine.js, copied byte-for-byte
// from Arcana (src/pathfinder-ml-xp.js). This file is only the UI.
import { mountPage } from '../../core/shell.js';
import { h, numberField, selectField, stat, note, fold, table, short, fmt } from '../../core/ui.js';
import { calculatePathfinderMlXp, readPathfinderMlXp, savePathfinderMlXp, PATHFINDER_ML_BIOMES, PATHFINDER_ML_MAX } from './engine.js';

const { body } = mountPage();
let plan = readPathfinderMlXp();

const cur = numberField({ label: 'Current ML', value: plan.level, min: 1, max: PATHFINDER_ML_MAX, onInput: v => update({ level: v }) });
const tgt = numberField({ label: 'Target ML', value: plan.target, min: 1, max: PATHFINDER_ML_MAX, onInput: v => update({ target: v }) });
// Quick-target buttons are created once and updated in place, so a tap right after typing still lands.
const QUICK = [1, 5, 10, 25, 50, 'max'];
const quickBtns = QUICK.map(d => h('button', { class: 'a-btn', type: 'button', onclick: e => update({ target: Number(e.currentTarget.dataset.value) }) }, d === 'max' ? 'ML ' + PATHFINDER_ML_MAX : '+' + d));
const quick = { el: h('div', { class: 'a-chips' }, ...quickBtns) };
const progressVal = h('strong', { class: 'mlx-pct' });
const progress = h('input', { type: 'range', class: 'a-range', min: 0, max: 99, step: 1, value: plan.progress });
progress.addEventListener('input', () => update({ progress: Number(progress.value) }));
const mode = selectField({ label: 'Biome progression', value: plan.farmMode, options: [
  { value: 'auto', label: 'Auto: highest unlocked each level' }, { value: 'fixed', label: 'Farm one biome the whole way' }],
  onChange: v => update({ farmMode: v }) });
const biomeWrap = h('div');
const result = h('section', { class: 'mlx-result', 'aria-live': 'polite' });

body.append(
  h('section', { class: 'a-card a-stack' },
    h('div', { class: 'mlx-levels' }, cur.el, h('span', { class: 'mlx-arrow', 'aria-hidden': 'true' }, '→'), tgt.el),
    h('div', { class: 'a-field' }, h('span', {}, 'Quick target'), quick.el)),
  fold('Progress into current level', h('div', { class: 'a-stack' }, h('div', { class: 'mlx-prog' }, progress, progressVal)), { note: 'Optional' }),
  fold('Farming settings', h('div', { class: 'a-stack' }, mode.el, biomeWrap,
    note('Auto follows biome unlocks. Pick a fixed biome if you can\u2019t one-shot newly unlocked monsters yet.')), { note: 'Where you farm' }),
  result);

function update(patch = {}) {
  plan = savePathfinderMlXp({ ...plan, ...patch });
  if (document.activeElement !== cur.input) cur.input.value = plan.level;
  if (document.activeElement !== tgt.input) tgt.input.value = plan.target;
  tgt.input.min = plan.level;
  progress.value = plan.progress; progressVal.textContent = plan.progress + '%';
  mode.select.value = plan.farmMode;

  QUICK.forEach((d, i) => {
    const value = d === 'max' ? PATHFINDER_ML_MAX : Math.min(plan.level + d, PATHFINDER_ML_MAX);
    quickBtns[i].dataset.value = value;
    quickBtns[i].setAttribute('aria-pressed', String(value === plan.target));
  });

  biomeWrap.replaceChildren();
  if (plan.farmMode === 'fixed') {
    const sel = selectField({ label: 'Farming biome', value: plan.biome, onChange: v => update({ biome: v }),
      options: PATHFINDER_ML_BIOMES.map(b => ({ value: b.id, label: b.name + (b.unlockMl > plan.level ? ` (unlocks ML ${b.unlockMl})` : ''), disabled: b.unlockMl > plan.level })) });
    biomeWrap.append(sel.el);
  }
  draw(calculatePathfinderMlXp(plan));
}

function draw(m) {
  const [weak, reg, strong] = m.variants;
  const card = (v, sym) => h('div', { class: 'mlx-var mlx-' + v.id },
    h('div', { class: 'mlx-var-head' }, h('span', { class: 'mlx-sym' }, sym), h('div', {}, h('small', {}, v.delta), h('strong', {}, v.label))),
    h('div', { class: 'mlx-var-eta' }, '≈' + v.etaDisplay), h('small', {}, '≈' + fmt(v.kills) + ' kills'));

  // per-biome breakdown
  const byZone = [];
  for (const s of m.segments) {
    let z = byZone.at(-1);
    if (!z || z.biome !== s.biome) byZone.push(z = { biome: s.biome, from: s.level, to: s.level, xp: 0, kills: 0 });
    z.to = s.level; z.xp += s.needed; z.kills += s.perLevel[1].kills;
  }
  const name = id => PATHFINDER_ML_BIOMES.find(b => b.id === id)?.name || id;

  result.replaceChildren(...[
    h('div', { class: 'a-card a-card-accent' },
      h('div', { class: 'a-label' }, `ML ${m.level} → ${m.target}`),
      h('div', { class: 'a-big', style: 'margin:6px 0 2px' }, m.isComplete ? 'Done' : '≈' + reg.etaDisplay),
      h('small', { style: 'color:var(--muted)' }, 'Regular monsters · 1 kill per second · one-shot'),
      h('div', { class: 'a-row', style: 'margin-top:14px' }, stat('Total ML XP', '≈' + m.requiredDisplay), stat('Kills', '≈' + fmt(reg.kills)), stat('Levels', String(m.levels)))),
    m.isComplete ? note('You\u2019re already at the target. Pick a higher target ML.') : h('div', { class: 'mlx-vars' }, card(weak, '−'), card(reg, '◆'), card(strong, '+')),
    !m.modifiersAvailable ? note('The first two biomes don\u2019t get the ±10% monster position bonus.') : null,
    byZone.length ? table(
      [{ key: 'zone', label: 'Biome' }, { key: 'range', label: 'ML' }, { key: 'xp', label: 'XP', num: true }, { key: 'kills', label: 'Kills', num: true }],
      byZone.map(z => ({ zone: name(z.biome), range: z.from === z.to ? String(z.from) : `${z.from}–${z.to}`, xp: short(z.xp), kills: short(z.kills) })),
      { caption: 'Route' }) : null,
    m.earlyEstimated ? note(h('span', {}, h('strong', {}, 'Low-ML estimate. '), m.sparseEstimated ? 'ML 43–183 is interpolated between very few player reports; real numbers may differ a lot.' : 'Low levels use player reports with fitted values between them.'), 'warn') : null,
    fold('How this is calculated', h('div', { class: 'a-stack', style: 'color:var(--muted);font-size:15.5px' },
      h('p', { style: 'margin:0' }, 'XP needed per level is fitted to player screenshots (ML 2–42 reports, 33 screenshots from ML 184 to 482). It is not the game\u2019s formula.'),
      h('p', { style: 'margin:0' }, 'XP per kill = biome base × max(0.375, 1 + (ML − 280) / 400), then −10% / +10% for the weakest / strongest monster from Murky Depths on.'),
      h('p', { style: 'margin:0' }, 'Time assumes one ML-awarding kill per second with no downtime. Frenzy kills don\u2019t give ML XP.'),
      h('p', { style: 'margin:0' }, 'Biome unlock levels match game config 2026-11-13-009 (Season 2). Recheck when Season 3 data is out.')), { note: 'Formula and sources' }),
  ].filter(Boolean));
}
update();
