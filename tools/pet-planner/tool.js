// ============================================================
// Arcana Lite — Season 3 Pet Planner & Essence Calculator (v1)
// Uses verified in-game Pet Codex data + live Essence/refund
// observations. Extrapolated tiers are clearly marked Estimated.
// ============================================================
import { mountPage } from '../../core/shell.js';
import { h } from '../../core/ui.js';

const TIERS = [
  { id: 'common',  label: 'Common',          step: 10,  verified: false },
  { id: 'uncommon',label: 'Uncommon',        step: 15,  verified: false },
  { id: 'rare',    label: 'Rare',            step: 23,  verified: true  },
  { id: 'epic',    label: 'Epic',            step: 34,  verified: true  },
  { id: 'leg0',    label: 'Legendary (0★)',  step: 51,  verified: true  },
  { id: 'leg1',    label: 'Legendary (1★)',  step: 76,  verified: true  },
  { id: 'leg2',    label: 'Legendary (2★)',  step: 114, verified: false },
  { id: 'leg3',    label: 'Legendary (3★)',  step: 171, verified: false },
  { id: 'leg4',    label: 'Legendary (4★)',  step: 256, verified: false },
  { id: 'leg5',    label: 'Legendary (5★)',  step: 384, verified: false },
];

const PETS = [
  { name: 'Crow', el: 'Air', sig: 'Omen', s1: 'Crit Damage', s2: 'Experience Gain' },
  { name: 'Piglet', el: 'Air', sig: 'Truffle Nose', s1: 'Item Drops', s2: 'Experience Gain' },
  { name: 'Batella', el: 'Air', sig: 'Echo', s1: 'Crit Chance', s2: 'Dodge Chance' },
  { name: 'Wasp', el: 'Air', sig: 'Sting', s1: 'Attack Damage', s2: 'Crit Chance' },
  { name: 'Patataj', el: 'Earth', sig: 'Gallop', s1: 'Attack Damage', s2: 'Extra Hit Chance' },
  { name: 'Bear', el: 'Earth', sig: 'Maul', s1: 'Attack Damage', s2: 'Max Life' },
  { name: 'Mole', el: 'Earth', sig: 'Burrow', s1: 'Gold Gain', s2: 'Item Drops' },
  { name: 'Dragon', el: 'Fire', sig: 'Inferno', s1: 'Attack Damage', s2: 'Crit Damage' },
  { name: 'Kurcze', el: 'Fire', sig: 'Ember', s1: 'Attack Damage', s2: 'Experience Gain' },
  { name: 'Diablo', el: 'Fire', sig: 'Hellfire', s1: 'Crit Damage', s2: 'Double Damage Chance' },
  { name: 'Tuptus', el: 'Fire', sig: 'Stomp', s1: 'Retaliation', s2: 'Crit Damage' },
  { name: 'Uniwhale', el: 'Mystery', sig: 'Deep Song', s1: 'Pet Damage', s2: 'Experience Gain' },
  { name: 'Llamuck', el: 'Mystery', sig: 'Spit Take', s1: 'Pet Damage', s2: 'Extra Hit Chance' },
  { name: 'Bee', el: 'Mystery', sig: 'Drill', s1: 'Double Damage Chance', s2: 'Experience Gain' },
  { name: 'Bober', el: 'Nature', sig: 'Dam', s1: 'Defense', s2: 'Max Life' },
  { name: 'Zbakus', el: 'Nature', sig: 'Overgrowth', s1: 'Max Life', s2: 'Experience Gain' },
  { name: 'Krowka', el: 'Nature', sig: 'Cream', s1: 'Gold Gain', s2: 'Max Life' },
  { name: 'Byczku', el: 'Physical', sig: 'Stampede', s1: 'Attack Damage', s2: 'Retaliation' },
  { name: 'Dillo', el: 'Physical', sig: 'Roll Up', s1: 'Defense', s2: 'Retaliation' },
  { name: 'Janus', el: 'Physical', sig: 'Two Faces', s1: 'Attack Damage', s2: 'Defense' },
  { name: 'Grzybek', el: 'Poison', sig: 'Spores', s1: 'Retaliation', s2: 'Pet Damage' },
  { name: 'Mr. Frog', el: 'Poison', sig: 'Toxic Leap', s1: 'Pet Damage', s2: 'Crit Damage' },
  { name: 'Hebi', el: 'Poison', sig: 'Venom', s1: 'Attack Damage', s2: 'Pet Damage' },
  { name: 'Octopusia', el: 'Poison', sig: 'Ink Cloud', s1: 'Dodge Chance', s2: 'Pet Damage' },
  { name: 'Lemonic', el: 'Poison', sig: 'Zest', s1: 'Gold Gain', s2: 'Crit Chance' },
  { name: 'Mammoth', el: 'Water', sig: 'Glacier', s1: 'Max Life', s2: 'Retaliation' },
  { name: 'Seal', el: 'Water', sig: 'Tidal', s1: 'Pet Damage', s2: 'Max Life' },
  { name: 'Zolwik', el: 'Water', sig: 'Crystal Shell', s1: 'Block Chance', s2: 'Max Life' },
  { name: 'Ameba', el: 'Water', sig: 'Split', s1: 'Extra Hit Chance', s2: 'Double Damage Chance' },
];

const NATURES = ['Fierce', 'Feral', 'Thorny', 'Keen', 'Hardy', 'Lucky'];
const INSTINCTS = [
  'None', 'Lone Wolf', 'One Blood', 'Rainbow Pact',
  'Purebred', 'Elder', "Runt's Luck", 'Twin Soul', 'Specialist',
];

const { body } = mountPage();

const state = {
  tab: 'essence', // 'essence' | 'team'
  fromTier: 2,    // Rare
  fromStep: 1,
  toTier: 5,      // Legendary 1★
  rerolls: 0,
  fedEssence: 251,
  baseRelease: 14,
  slots: [
    { name: 'Dragon', nature: 'Fierce', instinct: 'Twin Soul' },
    { name: 'Crow', nature: 'Fierce', instinct: 'Lone Wolf' },
    { name: 'Patataj', nature: 'Fierce', instinct: 'Elder' },
    { name: 'Ameba', nature: 'Keen', instinct: 'Rainbow Pact' },
  ],
};

function calcEssenceCost(fromTier, fromStep, toTier) {
  let total = 0;
  let hasEst = false;
  if (fromTier >= toTier) return { total: 0, hasEst: false, steps: 0 };
  let steps = 0;
  for (let t = fromTier; t < toTier; t++) {
    const startStep = t === fromTier ? fromStep : 1;
    const count = Math.max(0, 6 - startStep); // steps remaining in 5-step cycle
    total += count * TIERS[t].step;
    steps += count;
    if (!TIERS[t].verified) hasEst = true;
  }
  return { total, hasEst, steps };
}

function rerollShardCost(n) {
  // Verified sequence per draft: 10 → 20 → 40 (doubles each reroll)
  let sum = 0;
  for (let i = 0; i < n; i++) sum += 10 * (2 ** i);
  return sum;
}

function renderEssenceTab() {
  const { total, hasEst, steps } = calcEssenceCost(state.fromTier, state.fromStep, state.toTier);
  const refund95 = Math.floor(state.fedEssence * 0.95);
  const netLoss = Math.max(0, state.fedEssence - refund95);
  const totalReturn = refund95 + state.baseRelease;
  const shards = rerollShardCost(state.rerolls);

  const costCard = h('div', { class: 'pp-card' },
    h('h3', {}, 'Essence & Rebirth Cost Estimator'),
    h('div', { class: 'pp-grid' },
      h('label', { class: 'pp-field' }, 'Starting tier',
        h('select', {
          onchange: (e) => {
            state.fromTier = Number(e.target.value);
            if (state.toTier <= state.fromTier) state.toTier = Math.min(TIERS.length - 1, state.fromTier + 1);
            render();
          },
        }, ...TIERS.slice(0, -1).map((t, i) => h('option', { value: i, selected: i === state.fromTier }, `${t.label}${t.verified ? '' : ' (Est.)'}`)))),
      h('label', { class: 'pp-field' }, 'Current step (1–5)',
        h('select', {
          onchange: (e) => { state.fromStep = Number(e.target.value); render(); },
        }, ...[1, 2, 3, 4, 5].map(s => h('option', { value: s, selected: s === state.fromStep }, `Step ${s} of 5`)))),
      h('label', { class: 'pp-field' }, 'Target tier',
        h('select', {
          onchange: (e) => { state.toTier = Number(e.target.value); render(); },
        }, ...TIERS.map((t, i) => h('option', { value: i, selected: i === state.toTier, disabled: i <= state.fromTier }, `${t.label}${t.verified ? '' : ' (Est.)'}`)))),
      h('label', { class: 'pp-field' }, 'Rerolls on a single draft',
        h('input', {
          type: 'number', min: 0, max: 6, value: state.rerolls,
          onchange: (e) => { state.rerolls = Math.max(0, Math.min(6, parseInt(e.target.value, 10) || 0)); render(); },
        }))),
    h('div', { class: 'pp-stats' },
      h('div', { class: 'pp-stat' + (hasEst ? ' is-est' : '') },
        h('small', {}, hasEst ? 'Total Essence (Est.)' : 'Total Essence (Verified)'),
        h('strong', {}, `${total.toLocaleString()}`)),
      h('div', { class: 'pp-stat' },
        h('small', {}, 'Evolution Steps'),
        h('strong', {}, `${steps}`)),
      h('div', { class: 'pp-stat' },
        h('small', {}, 'Reroll Cost (Shards)'),
        h('strong', {}, `${shards.toLocaleString()}`))),
    hasEst ? h('div', { class: 'pp-alert is-warn' },
      'Includes estimated tiers (Common/Uncommon or Legendary 2★+) projected with the verified ×1.5 multiplier per tier. Rare → Legendary 1★ values are verified live.') : null,
    h('table', { class: 'pp-table' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Tier'), h('th', {}, 'Per Step'), h('th', {}, '5-Step Cycle'), h('th', {}, 'Status'))),
      h('tbody', {}, ...TIERS.map((t, i) => h('tr', { class: (i >= state.fromTier && i < state.toTier) ? 'is-in-range' : '' },
        h('td', {}, t.label),
        h('td', {}, String(t.step)),
        h('td', {}, String(t.step * 5)),
        h('td', {}, t.verified ? 'Verified' : 'Est.'))))));

  const refundCard = h('div', { class: 'pp-card' },
    h('h3', {}, '95% Release Refund Calculator'),
    h('div', { class: 'pp-grid' },
      h('label', { class: 'pp-field' }, 'Essence fed into pet',
        h('input', {
          type: 'number', min: 0, value: state.fedEssence,
          onchange: (e) => { state.fedEssence = Math.max(0, parseInt(e.target.value, 10) || 0); render(); },
        })),
      h('label', { class: 'pp-field' }, 'Base release Essence (Rare/Epic ≈ 14)',
        h('input', {
          type: 'number', min: 0, value: state.baseRelease,
          onchange: (e) => { state.baseRelease = Math.max(0, parseInt(e.target.value, 10) || 0); render(); },
        }))),
    h('div', { class: 'pp-stats' },
      h('div', { class: 'pp-stat' }, h('small', {}, '95% Fed Refund'), h('strong', {}, `${refund95.toLocaleString()}`)),
      h('div', { class: 'pp-stat' }, h('small', {}, 'Total Returned'), h('strong', {}, `${totalReturn.toLocaleString()}`)),
      h('div', { class: 'pp-stat' }, h('small', {}, '5% Net Loss'), h('strong', {}, `${netLoss.toLocaleString()}`))),
    h('small', { class: 'pp-sig' }, 'Reshape on a full 5/5 Epic pet costs 17 Pet Essence (or a token) and keeps the slot rank.'));

  return h('div', { class: 'pp-root' }, costCard, refundCard);
}

function renderTeamTab() {
  const chosen = state.slots.map(s => PETS.find(p => p.name === s.name) || PETS[0]);
  const elCounts = {};
  const instCounts = {};
  const speciesCounts = {};
  for (let i = 0; i < 4; i++) {
    elCounts[chosen[i].el] = (elCounts[chosen[i].el] || 0) + 1;
    speciesCounts[chosen[i].name] = (speciesCounts[chosen[i].name] || 0) + 1;
    const inst = state.slots[i].instinct;
    if (inst && inst !== 'None') instCounts[inst] = (instCounts[inst] || 0) + 1;
  }
  const uniqueEls = Object.keys(elCounts).length;
  const alerts = [];

  if (uniqueEls === 4) {
    alerts.push(h('div', { class: 'pp-alert is-ok' }, 'Rainbow Pact ready — 4 unique elements (qualifies every pet for Lone Wolf & maxes Rainbow bonds).'));
  } else if (uniqueEls === 1) {
    const el = Object.keys(elCounts)[0];
    alerts.push(h('div', { class: 'pp-alert is-ok' }, `One Blood ready — all 4 pets are ${el} (maxes Kin bonds).`));
  } else {
    alerts.push(h('div', { class: 'pp-alert is-warn' }, `Mixed elements (${uniqueEls} unique) — neither Rainbow Pact (4 unique) nor One Blood (1 element) is active.`));
  }

  for (const [inst, count] of Object.entries(instCounts)) {
    if (count > 1) {
      alerts.push(h('div', { class: 'pp-alert is-err' }, `Duplicate Instinct: ${inst} appears ${count}× — each Instinct counts only once per team.`));
    }
    if (inst === 'Rainbow Pact' && uniqueEls !== 4) {
      alerts.push(h('div', { class: 'pp-alert is-warn' }, 'Rainbow Pact is selected, but the team does not have 4 unique elements.'));
    }
    if (inst === 'One Blood' && uniqueEls !== 1) {
      alerts.push(h('div', { class: 'pp-alert is-warn' }, 'One Blood is selected, but the team does not share 1 element.'));
    }
  }
  for (const [name, count] of Object.entries(speciesCounts)) {
    if (count > 1) {
      alerts.push(h('div', { class: 'pp-alert is-warn' }, `${name} is slotted ${count}× — duplicate Signatures still hit the 2-pet mutation cap.`));
    }
  }

  const slotCards = state.slots.map((slot, i) => {
    const pet = chosen[i];
    const alone = elCounts[pet.el] === 1;
    const lwBadge = slot.instinct === 'Lone Wolf'
      ? (alone ? h('span', { class: 'pp-badge is-ok' }, 'LW Active') : h('span', { class: 'pp-badge is-err' }, 'LW Inactive'))
      : h('span', { class: 'pp-badge' }, pet.el);

    return h('div', { class: 'pp-slot' },
      h('div', { class: 'pp-slot-head' }, h('span', {}, `Position ${i + 1}`), lwBadge),
      h('div', { class: 'pp-grid' },
        h('label', { class: 'pp-field' }, 'Pet',
          h('select', {
            onchange: (e) => { slot.name = e.target.value; render(); },
          }, ...PETS.map(p => h('option', { value: p.name, selected: p.name === slot.name }, `${p.name} (${p.el})`)))),
        h('label', { class: 'pp-field' }, 'Nature (2× odds)',
          h('select', {
            onchange: (e) => { slot.nature = e.target.value; render(); },
          }, ...NATURES.map(n => h('option', { value: n, selected: n === slot.nature }, n))))),
      h('label', { class: 'pp-field' }, 'Legendary Instinct',
        h('select', {
          onchange: (e) => { slot.instinct = e.target.value; render(); },
        }, ...INSTINCTS.map(ins => h('option', { value: ins, selected: ins === slot.instinct }, ins)))),
      h('div', { class: 'pp-sig' }, `Signature: ${pet.sig} — ${pet.s1} + ${pet.s2}`));
  });

  // Signature stat coverage summary
  const sigStats = {};
  for (const pet of chosen) {
    sigStats[pet.s1] = (sigStats[pet.s1] || 0) + 1;
    sigStats[pet.s2] = (sigStats[pet.s2] || 0) + 1;
  }

  return h('div', { class: 'pp-root' },
    h('div', { class: 'pp-card' }, h('h3', {}, 'Team Checks'), h('div', { class: 'pp-alerts' }, ...alerts)),
    h('div', { class: 'pp-card' }, h('h3', {}, '4-Pet Lineup'), ...slotCards),
    h('div', { class: 'pp-card' },
      h('h3', {}, 'Signature Stat Overlap'),
      h('div', { class: 'pp-sig' },
        Object.entries(sigStats).map(([k, v]) => `${k} ×${v}`).join('  ·  '))));
}

function render() {
  const tabs = h('div', { class: 'pp-tabs' },
    h('button', {
      type: 'button', class: 'pp-tab' + (state.tab === 'essence' ? ' is-active' : ''),
      onclick: () => { state.tab = 'essence'; render(); },
    }, 'Essence & Refunds'),
    h('button', {
      type: 'button', class: 'pp-tab' + (state.tab === 'team' ? ' is-active' : ''),
      onclick: () => { state.tab = 'team'; render(); },
    }, '4-Pet Team Checker'));
  body.replaceChildren(h('div', { class: 'pp-root' }, tabs, state.tab === 'essence' ? renderEssenceTab() : renderTeamTab()));
}

render();
