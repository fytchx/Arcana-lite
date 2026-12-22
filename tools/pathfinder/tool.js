// ============================================================
// PATHFINDER + UPGRADE COSTS — Unified Season 3 Tool
// Combines forward Upgrade Cost planning (materials only, zero gold)
// with reverse biome-first Pathfinder farming routes & material lookup.
// ============================================================
import { mountPage } from '../../core/shell.js';
import { h, note, fold, store } from '../../core/ui.js';
import { PF_DATA } from './data.js';

const { body } = mountPage();
const saved = store('pathfinder-v2');

const MAX_TIER = 6;
const MAX_AWAKEN = 30;
const FAIL_REFUND_PCT = PF_DATA.meta.failRefundPct ?? 0.3;

const defaultSlotState = () => ({
  curTier: 1,
  curLevel: 0,
  curAwaken: 0,
  pity: 0,
  tgtTier: 4,
  tgtLevel: 0,
  tgtAwaken: 0,
});

const defaultSlots = () => {
  const map = {};
  for (const s of PF_DATA.slots) map[s.id] = defaultSlotState();
  return map;
};

const state = saved.get({
  tab: 'planner',          // 'planner' | 'route' | 'lookup'
  scope: 'single',         // 'single' | 'all'
  activeSlot: 'weapon_1',
  mode: 'expected',        // 'expected' (pity + 30% refund) | 'base' (1 try per step)
  hideDone: false,
  lookupQuery: '',
  lookupType: 'all',
  slots: defaultSlots(),
  owned: {},               // slug -> number
  lastImportMeta: null,
});

// Ensure all 11 slots exist even if localStorage came from an older shape
if (!state.slots) state.slots = defaultSlots();
for (const s of PF_DATA.slots) {
  if (!state.slots[s.id]) state.slots[s.id] = defaultSlotState();
}
if (!state.owned) state.owned = {};

function persist() {
  saved.set(state);
}

// ------------------------------------------------------------
// Math helpers: exact S3 pity_step = 1 - fail & fail_refund_pct
// ------------------------------------------------------------
function expectedAttempts(failChance, startPity = 0) {
  const f = Math.max(0, Math.min(0.9999, Number(failChance) || 0));
  if (f <= 0) return 1;
  const step = 1 - f;
  // Simulate exact Markov absorption: attempt k has success prob min(1, (1 - f) + pity_k * step)
  let survival = 1;
  let exp = 0;
  let pity = Math.max(0, Number(startPity) || 0);
  for (let k = 0; k < 200; k++) {
    const pSucc = Math.min(1, (1 - f) + pity * step);
    exp += survival;
    if (pSucc >= 1) break;
    survival *= (1 - pSucc);
    pity += 1;
    if (survival < 1e-9) break;
  }
  return exp;
}

// Effective net material multiplier accounting for 30% refund on failed attempts
function expectedMatFactor(failChance, startPity = 0) {
  const attempts = expectedAttempts(failChance, startPity);
  const fails = Math.max(0, attempts - 1);
  return 1 + fails * (1 - FAIL_REFUND_PCT);
}

function tierMaxLevel(tier) {
  return PF_DATA.tiers[String(tier)]?.max_level ?? 0;
}

function tierName(tier) {
  return PF_DATA.tiers[String(tier)]?.name ?? `Tier ${tier}`;
}

function clampSlot(slot) {
  slot.curTier = Math.max(1, Math.min(MAX_TIER, parseInt(slot.curTier, 10) || 1));
  slot.tgtTier = Math.max(slot.curTier, Math.min(MAX_TIER, parseInt(slot.tgtTier, 10) || slot.curTier));
  slot.curLevel = Math.max(0, Math.min(tierMaxLevel(slot.curTier), parseInt(slot.curLevel, 10) || 0));
  slot.tgtLevel = Math.max(0, Math.min(tierMaxLevel(slot.tgtTier), parseInt(slot.tgtLevel, 10) || 0));
  slot.curAwaken = Math.max(0, Math.min(MAX_AWAKEN, parseInt(slot.curAwaken, 10) || 0));
  slot.tgtAwaken = Math.max(slot.curAwaken, Math.min(MAX_AWAKEN, parseInt(slot.tgtAwaken, 10) || slot.curAwaken));
  if (slot.curTier === slot.tgtTier && slot.tgtLevel < slot.curLevel) {
    slot.tgtLevel = slot.curLevel;
  }
  if (slot.curAwaken > 0 || slot.tgtAwaken > 0) {
    // Awakening requires Tier 6 maxed in the codex model
    if (slot.tgtAwaken > slot.curAwaken) {
      slot.tgtTier = MAX_TIER;
      slot.tgtLevel = tierMaxLevel(MAX_TIER);
    }
  }
  return slot;
}

// Build ordered list of upgrade steps for one slot
function buildStepsForSlot(slot, slotId) {
  const s = clampSlot({ ...slot });
  const steps = [];
  let pityPending = Math.max(0, Number(s.pity) || 0);

  // Normal tiers 1..6
  for (let t = s.curTier; t <= s.tgtTier; t++) {
    const tObj = PF_DATA.tiers[String(t)];
    if (!tObj) continue;
    const startLvl = t === s.curTier ? s.curLevel : 0;
    const endLvl = t === s.tgtTier ? s.tgtLevel : tObj.max_level;
    for (const row of tObj.rows) {
      if (row.current >= startLvl && row.target <= endLvl) {
        const mats = {};
        if (row.fragment_slug && row.fragments) mats[row.fragment_slug] = (mats[row.fragment_slug] || 0) + row.fragments;
        for (const [slug, q] of Object.entries(row.monster_materials || {})) {
          mats[slug] = (mats[slug] || 0) + q;
        }
        const fail = row.fail || 0;
        steps.push({
          slotId,
          kind: 'level',
          label: `T${t} ${tObj.name} +${row.current}→+${row.target}`,
          fail,
          attempts: expectedAttempts(fail, pityPending),
          factor: state.mode === 'expected' ? expectedMatFactor(fail, pityPending) : 1,
          mats,
        });
        pityPending = 0; // only applies to the immediate next attempt
      }
    }
    if (t < s.tgtTier) {
      const tu = PF_DATA.tier_upgrades.find(x => x.from_tier === t && x.to_tier === t + 1);
      if (tu) {
        const mats = {};
        if (tu.essence?.slug) mats[tu.essence.slug] = (mats[tu.essence.slug] || 0) + (tu.essence.quantity || 0);
        for (const [slug, q] of Object.entries(tu.monster_materials || {})) {
          mats[slug] = (mats[slug] || 0) + q;
        }
        const fail = tu.fail || 0;
        steps.push({
          slotId,
          kind: 'tier',
          label: `Tier-Up T${t}→T${t + 1} (${tierName(t + 1)})`,
          fail,
          attempts: expectedAttempts(fail, pityPending),
          factor: state.mode === 'expected' ? expectedMatFactor(fail, pityPending) : 1,
          mats,
        });
        pityPending = 0;
      }
    }
  }

  // Awakening ranks (curAwaken+1 .. tgtAwaken)
  if (s.tgtAwaken > s.curAwaken) {
    for (let rank = s.curAwaken + 1; rank <= s.tgtAwaken; rank++) {
      const aRows = PF_DATA.awaken.rows[String(rank)] || [];
      for (const row of aRows) {
        const mats = {};
        if (row.fragment_slug && row.fragments) mats[row.fragment_slug] = (mats[row.fragment_slug] || 0) + row.fragments;
        for (const [slug, q] of Object.entries(row.monster_materials || {})) {
          mats[slug] = (mats[slug] || 0) + q;
        }
        for (const ex of row.extra_materials || []) {
          if (ex.slug && ex.quantity) mats[ex.slug] = (mats[ex.slug] || 0) + ex.quantity;
        }
        const fail = row.fail || 0;
        steps.push({
          slotId,
          kind: 'awaken-lvl',
          label: `Awaken ${rank} +${row.current}→+${row.target}`,
          fail,
          attempts: expectedAttempts(fail, 0),
          factor: state.mode === 'expected' ? expectedMatFactor(fail, 0) : 1,
          mats,
        });
      }
      const tr = PF_DATA.awaken.transitions.find(x => x.rank === rank);
      if (tr) {
        const mats = {};
        for (const m of tr.materials || []) {
          if (m.slug && m.quantity) mats[m.slug] = (mats[m.slug] || 0) + m.quantity;
        }
        const fail = tr.fail || 0;
        steps.push({
          slotId,
          kind: 'awaken-up',
          label: `Awaken Rank-Up → A${rank}`,
          fail,
          attempts: expectedAttempts(fail, 0),
          factor: state.mode === 'expected' ? expectedMatFactor(fail, 0) : 1,
          mats,
        });
      }
    }
  }

  return steps;
}

function aggregatePlan() {
  const slotIds = state.scope === 'all' ? PF_DATA.slots.map(s => s.id) : [state.activeSlot];
  const allSteps = [];
  const totals = {};        // slug -> float
  const matSlots = {};      // slug -> Set(slotId)
  const matStepCount = {};  // slug -> number
  let totalAttempts = 0;

  for (const id of slotIds) {
    const steps = buildStepsForSlot(state.slots[id], id);
    for (const st of steps) {
      allSteps.push(st);
      totalAttempts += state.mode === 'expected' ? st.attempts : 1;
      for (const [slug, q] of Object.entries(st.mats)) {
        const amt = q * st.factor;
        totals[slug] = (totals[slug] || 0) + amt;
        if (!matSlots[slug]) matSlots[slug] = new Set();
        matSlots[slug].add(id);
        matStepCount[slug] = (matStepCount[slug] || 0) + 1;
      }
    }
  }

  const entries = Object.entries(totals).map(([slug, neededRaw]) => {
    const meta = PF_DATA.materials[slug] || { name: slug, type: 'other', sourceBiome: '', sourceMonster: '' };
    const needed = Math.ceil(neededRaw);
    const owned = Math.max(0, parseInt(state.owned[slug], 10) || 0);
    const missing = Math.max(0, needed - owned);
    return {
      slug,
      name: meta.name,
      type: meta.type,
      sourceBiome: meta.sourceBiome,
      sourceMonster: meta.sourceMonster,
      needed,
      owned,
      missing,
      done: missing === 0,
      slotCount: matSlots[slug]?.size || 1,
      stepCount: matStepCount[slug] || 1,
    };
  });

  // Sort: missing desc, monster_material first, then alpha
  entries.sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    if (b.missing !== a.missing) return b.missing - a.missing;
    return a.name.localeCompare(b.name);
  });

  return { slotIds, allSteps, entries, totalAttempts };
}

// Reverse lookup index: every step across the entire game that uses a material
function buildMaterialUsageIndex() {
  const idx = {};
  const add = (slug, label, qty, group) => {
    if (!idx[slug]) idx[slug] = [];
    idx[slug].push({ label, qty, group });
  };
  for (const [t, tObj] of Object.entries(PF_DATA.tiers)) {
    for (const r of tObj.rows) {
      if (r.fragment_slug && r.fragments) add(r.fragment_slug, `T${t} ${tObj.name} +${r.current}→+${r.target}`, r.fragments, `Tier ${t}`);
      for (const [slug, q] of Object.entries(r.monster_materials || {})) {
        add(slug, `T${t} ${tObj.name} +${r.current}→+${r.target}`, q, `Tier ${t}`);
      }
    }
  }
  for (const tu of PF_DATA.tier_upgrades) {
    if (tu.essence?.slug) add(tu.essence.slug, `T${tu.from_tier}→T${tu.to_tier} Tier-Up`, tu.essence.quantity, 'Tier-Up');
    for (const [slug, q] of Object.entries(tu.monster_materials || {})) {
      add(slug, `T${tu.from_tier}→T${tu.to_tier} Tier-Up`, q, 'Tier-Up');
    }
  }
  for (const [rank, rows] of Object.entries(PF_DATA.awaken.rows)) {
    for (const r of rows) {
      if (r.fragment_slug && r.fragments) add(r.fragment_slug, `A${rank} +${r.current}→+${r.target}`, r.fragments, `Awaken ${rank}`);
      for (const [slug, q] of Object.entries(r.monster_materials || {})) add(slug, `A${rank} +${r.current}→+${r.target}`, q, `Awaken ${rank}`);
      for (const ex of r.extra_materials || []) add(ex.slug, `A${rank} +${r.current}→+${r.target}`, ex.quantity, `Awaken ${rank}`);
    }
  }
  for (const tr of PF_DATA.awaken.transitions) {
    for (const m of tr.materials || []) add(m.slug, `Awaken → A${tr.rank}`, m.quantity, 'Awaken Gate');
  }
  return idx;
}

const USAGE_INDEX = buildMaterialUsageIndex();

function fmtNum(n) {
  return Math.round(n).toLocaleString('en-US');
}

// ------------------------------------------------------------
// AetherLens / Forge Options JSON Importer
// ------------------------------------------------------------
function parseImportedJson(rawText) {
  const data = JSON.parse(rawText);
  let forgePayload = null;

  if (Array.isArray(data?.tracks)) {
    forgePayload = data;
  } else if (Array.isArray(data?.endpoint_catalog)) {
    // Full AetherLens Explorer v2 export
    const hit = data.endpoint_catalog.find(e => typeof e?.endpoint === 'string' && e.endpoint.endsWith('/api/forge/options'));
    if (hit?.example_payload?.tracks) forgePayload = hit.example_payload;
  } else if (data?.player_materials && !data?.tracks) {
    // Partial materials-only payload
    forgePayload = { tracks: [], player_materials: data.player_materials };
  }

  if (!forgePayload) {
    throw new Error('Could not find /api/forge/options tracks or player_materials in that JSON.');
  }

  let updatedSlots = 0;
  for (const tr of forgePayload.tracks || []) {
    const id = tr.track || tr.slot;
    if (!id || !state.slots[id]) continue;
    const s = state.slots[id];
    s.curTier = tr.tier ?? s.curTier;
    s.curLevel = tr.level ?? s.curLevel;
    s.curAwaken = tr.awaken ?? 0;
    s.pity = tr.pity_counter ?? 0;
    if (s.tgtTier < s.curTier) s.tgtTier = s.curTier;
    if (s.tgtTier === s.curTier && s.tgtLevel < s.curLevel) s.tgtLevel = s.curLevel;
    if (s.tgtAwaken < s.curAwaken) s.tgtAwaken = s.curAwaken;
    clampSlot(s);
    updatedSlots++;
  }

  let updatedMats = 0;
  const pm = forgePayload.player_materials;
  if (Array.isArray(pm)) {
    for (const m of pm) {
      if (m?.slug != null && typeof m.quantity === 'number') {
        state.owned[m.slug] = Math.max(0, Math.floor(m.quantity));
        updatedMats++;
      }
    }
  } else if (pm && typeof pm === 'object') {
    for (const [slug, q] of Object.entries(pm)) {
      if (typeof q === 'number') {
        state.owned[slug] = Math.max(0, Math.floor(q));
        updatedMats++;
      }
    }
  }

  state.lastImportMeta = {
    at: new Date().toLocaleString(),
    slots: updatedSlots,
    mats: updatedMats,
  };
  persist();
  return state.lastImportMeta;
}

// ------------------------------------------------------------
// UI Modal (Import JSON & Material Detail)
// ------------------------------------------------------------
let activeModal = null;
function closeModal() {
  if (activeModal) {
    activeModal.remove();
    activeModal = null;
  }
}

function openMaterialModal(slug) {
  closeModal();
  const meta = PF_DATA.materials[slug] || { name: slug, type: 'other', sourceBiome: '', sourceMonster: '' };
  const usages = USAGE_INDEX[slug] || [];
  const owned = parseInt(state.owned[slug], 10) || 0;

  // Group usages by tier/stage
  const byGroup = new Map();
  for (const u of usages) {
    if (!byGroup.has(u.group)) byGroup.set(u.group, { count: 0, total: 0, samples: [] });
    const g = byGroup.get(u.group);
    g.count++;
    g.total += u.qty;
    if (g.samples.length < 3) g.samples.push(`${u.label} (${u.qty})`);
  }

  const ownedField = h('input', {
    class: 'pf-owned-input',
    type: 'number',
    min: 0,
    value: owned,
    oninput: e => {
      state.owned[slug] = Math.max(0, parseInt(e.target.value, 10) || 0);
      persist();
      render();
    },
  });

  const modal = h('div', { class: 'pf-modal-backdrop', onclick: e => { if (e.target === modal) closeModal(); } },
    h('div', { class: 'pf-modal' },
      h('div', { class: 'pf-section-title' },
        h('span', {}, meta.name),
        h('button', { class: 'pf-btn pf-btn-sm', onclick: closeModal }, 'Close'),
      ),
      h('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px' },
        h('span', { class: 'pf-badge pf-badge-accent' }, meta.type.replace('_', ' ')),
        meta.sourceBiome ? h('span', { class: 'pf-badge' }, meta.sourceBiome) : null,
        meta.sourceMonster ? h('span', { class: 'pf-badge' }, meta.sourceMonster) : null,
        h('span', { class: 'pf-badge' }, `${usages.length} upgrade steps`),
      ),
      h('div', { style: 'display:flex;align-items:center;gap:10px;margin-bottom:12px' },
        h('span', { class: 'pf-muted' }, 'Owned in bag:'),
        ownedField,
      ),
      h('div', { class: 'pf-section-title', style: 'margin-top:8px' }, 'Where it is spent'),
      usages.length === 0
        ? h('p', { class: 'pf-muted' }, 'Not consumed in standard tier/awaken forge recipes (used for crafting, rerolling, or drop bonus enhancement).')
        : h('div', { class: 'pf-step-table-wrap' },
            h('table', { class: 'pf-table' },
              h('thead', {}, h('tr', {}, h('th', {}, 'Stage'), h('th', {}, 'Steps'), h('th', {}, 'Base Total'), h('th', {}, 'Examples'))),
              h('tbody', {}, ...Array.from(byGroup.entries()).map(([grp, info]) =>
                h('tr', {},
                  h('td', {}, grp),
                  h('td', {}, String(info.count)),
                  h('td', {}, fmtNum(info.total)),
                  h('td', { class: 'pf-muted' }, info.samples.join(', ')),
                ),
              )),
            ),
          ),
    ),
  );
  activeModal = modal;
  document.body.append(modal);
}

function openImportModal() {
  closeModal();
  const statusEl = h('div', {});
  const ta = h('textarea', {
    class: 'pf-textarea',
    placeholder: 'Paste an AetherLens Explorer v2 JSON export OR a raw /api/forge/options response here…',
  });

  const fileInput = h('input', {
    type: 'file',
    accept: '.json,application/json',
    style: 'display:none',
    onchange: async e => {
      const file = e.target.files?.[0];
      if (!file) return;
      ta.value = await file.text();
    },
  });

  const modal = h('div', { class: 'pf-modal-backdrop', onclick: e => { if (e.target === modal) closeModal(); } },
    h('div', { class: 'pf-modal' },
      h('div', { class: 'pf-section-title' },
        h('span', {}, 'Import live forge state'),
        h('button', { class: 'pf-btn pf-btn-sm', onclick: closeModal }, 'Close'),
      ),
      h('p', { class: 'pf-muted', style: 'margin-top:0' },
        'Works with any AetherLens Explorer JSON export or raw /api/forge/options response. Loads all 11 slot levels, pity counters, and owned materials locally in your browser.',
      ),
      ta,
      h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px' },
        h('button', { class: 'pf-btn pf-btn-accent', onclick: () => {
          try {
            const res = parseImportedJson(ta.value);
            statusEl.replaceChildren(h('div', { class: 'pf-status-msg' }, `Imported ${res.slots} slots and ${res.mats} material counts.`));
            render();
            setTimeout(closeModal, 700);
          } catch (err) {
            statusEl.replaceChildren(h('div', { class: 'pf-status-msg is-err' }, err.message));
          }
        } }, 'Import JSON'),
        h('button', { class: 'pf-btn', onclick: () => fileInput.click() }, 'Choose .json file'),
        fileInput,
        h('button', { class: 'pf-btn', onclick: () => {
          state.owned = {};
          state.lastImportMeta = null;
          persist();
          render();
          statusEl.replaceChildren(h('div', { class: 'pf-status-msg' }, 'Cleared owned material counts.'));
        } }, 'Clear owned bag'),
      ),
      statusEl,
    ),
  );
  activeModal = modal;
  document.body.append(modal);
}

// ------------------------------------------------------------
// Quick presets
// ------------------------------------------------------------
function applyPreset(preset) {
  const targets = state.scope === 'all' ? PF_DATA.slots.map(s => s.id) : [state.activeSlot];
  for (const id of targets) {
    const s = state.slots[id];
    if (preset === 'next-tier') {
      if (s.curTier < MAX_TIER) {
        s.tgtTier = s.curTier + 1;
        s.tgtLevel = 0;
        s.tgtAwaken = s.curAwaken;
      } else {
        s.tgtLevel = tierMaxLevel(s.curTier);
      }
    } else if (preset === 'max-cur-tier') {
      s.tgtTier = s.curTier;
      s.tgtLevel = tierMaxLevel(s.curTier);
      s.tgtAwaken = s.curAwaken;
    } else if (preset === 't6-max') {
      s.tgtTier = MAX_TIER;
      s.tgtLevel = tierMaxLevel(MAX_TIER);
    } else if (preset === 'awaken-plus-1') {
      s.tgtTier = MAX_TIER;
      s.tgtLevel = tierMaxLevel(MAX_TIER);
      s.tgtAwaken = Math.min(MAX_AWAKEN, s.curAwaken + 1);
    }
    clampSlot(s);
  }
  persist();
  render();
}

// ------------------------------------------------------------
// View renderers
// ------------------------------------------------------------
const root = h('div', { class: 'a-stack' });
body.append(root);

function renderPlanner(plan) {
  const s = state.slots[state.activeSlot];
  const curSlotLabel = PF_DATA.slots.find(x => x.id === state.activeSlot)?.label || state.activeSlot;

  const controls = h('section', { class: 'a-card a-stack' },
    h('div', { style: 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px' },
      h('div', { class: 'pf-tabs' },
        h('button', { class: `pf-tab ${state.scope === 'single' ? 'is-active' : ''}`, onclick: () => { state.scope = 'single'; persist(); render(); } }, 'Single Slot'),
        h('button', { class: `pf-tab ${state.scope === 'all' ? 'is-active' : ''}`, onclick: () => { state.scope = 'all'; persist(); render(); } }, 'All 11 Slots'),
      ),
      h('div', { style: 'display:flex;flex-wrap:wrap;gap:6px' },
        h('button', { class: 'pf-btn pf-btn-sm', onclick: () => applyPreset('max-cur-tier') }, 'Max current tier'),
        h('button', { class: 'pf-btn pf-btn-sm', onclick: () => applyPreset('next-tier') }, 'Next tier'),
        h('button', { class: 'pf-btn pf-btn-sm', onclick: () => applyPreset('t6-max') }, 'T6 max'),
        h('button', { class: 'pf-btn pf-btn-sm', onclick: () => applyPreset('awaken-plus-1') }, '+1 Awaken'),
      ),
    ),

    // Slot selector strip
    h('div', { class: 'pf-slot-strip' },
      ...PF_DATA.slots.map(sl => {
        const st = state.slots[sl.id];
        return h('button', {
          class: `pf-slot-pill ${state.activeSlot === sl.id ? 'is-active' : ''}`,
          onclick: () => { state.activeSlot = sl.id; persist(); render(); },
        },
          sl.label,
          h('small', {}, `T${st.curTier}+${st.curLevel}${st.curAwaken ? ` A${st.curAwaken}` : ''} → T${st.tgtTier}+${st.tgtLevel}${st.tgtAwaken ? ` A${st.tgtAwaken}` : ''}`),
        );
      }),
    ),

    // Active slot editors
    h('div', { class: 'pf-grid-3', style: 'margin-top:6px' },
      h('div', { class: 'pf-field' },
        h('label', {}, `${curSlotLabel} Current Tier`),
        h('select', { class: 'pf-select', onchange: e => { s.curTier = +e.target.value; clampSlot(s); persist(); render(); } },
          ...Object.keys(PF_DATA.tiers).map(t => h('option', { value: t, selected: s.curTier === +t }, `T${t} — ${tierName(t)}`)),
        ),
      ),
      h('div', { class: 'pf-field' },
        h('label', {}, `Current Level (0–${tierMaxLevel(s.curTier)})`),
        h('input', { class: 'pf-input', type: 'number', min: 0, max: tierMaxLevel(s.curTier), value: s.curLevel, onchange: e => { s.curLevel = +e.target.value; clampSlot(s); persist(); render(); } }),
      ),
      h('div', { class: 'pf-field' },
        h('label', {}, `Current Awaken (0–${MAX_AWAKEN})`),
        h('input', { class: 'pf-input', type: 'number', min: 0, max: MAX_AWAKEN, value: s.curAwaken, onchange: e => { s.curAwaken = +e.target.value; clampSlot(s); persist(); render(); } }),
      ),
      h('div', { class: 'pf-field' },
        h('label', {}, 'Target Tier'),
        h('select', { class: 'pf-select', onchange: e => { s.tgtTier = +e.target.value; clampSlot(s); persist(); render(); } },
          ...Object.keys(PF_DATA.tiers).map(t => h('option', { value: t, selected: s.tgtTier === +t, disabled: +t < s.curTier }, `T${t} — ${tierName(t)}`)),
        ),
      ),
      h('div', { class: 'pf-field' },
        h('label', {}, `Target Level (0–${tierMaxLevel(s.tgtTier)})`),
        h('input', { class: 'pf-input', type: 'number', min: 0, max: tierMaxLevel(s.tgtTier), value: s.tgtLevel, onchange: e => { s.tgtLevel = +e.target.value; clampSlot(s); persist(); render(); } }),
      ),
      h('div', { class: 'pf-field' },
        h('label', {}, `Target Awaken (0–${MAX_AWAKEN})`),
        h('input', { class: 'pf-input', type: 'number', min: s.curAwaken, max: MAX_AWAKEN, value: s.tgtAwaken, onchange: e => { s.tgtAwaken = +e.target.value; clampSlot(s); persist(); render(); } }),
      ),
    ),

    h('div', { class: 'pf-toggle-row' },
      h('label', { class: 'pf-check' },
        h('input', { type: 'checkbox', checked: state.mode === 'expected', onchange: e => { state.mode = e.target.checked ? 'expected' : 'base'; persist(); render(); } }),
        'Pity-adjusted expected cost (S3 fail + 30% refund)',
      ),
      h('label', { class: 'pf-check' },
        h('input', { type: 'checkbox', checked: state.hideDone, onchange: e => { state.hideDone = e.target.checked; persist(); render(); } }),
        'Hide materials I already own enough of',
      ),
    ),
  );

  const missingEntries = plan.entries.filter(e => !e.done);
  const readyPct = plan.entries.length ? Math.round(((plan.entries.length - missingEntries.length) / plan.entries.length) * 100) : 100;
  const biomesNeeded = new Set(missingEntries.map(e => e.sourceBiome).filter(Boolean)).size;

  const summary = h('div', { class: 'pf-kpis' },
    h('div', { class: 'pf-kpi' },
      h('div', { class: 'pf-kpi-label' }, 'Steps Planned'),
      h('div', { class: 'pf-kpi-value' }, fmtNum(plan.allSteps.length)),
      h('div', { class: 'pf-kpi-sub' }, state.scope === 'all' ? 'across 11 slots' : curSlotLabel),
    ),
    h('div', { class: 'pf-kpi' },
      h('div', { class: 'pf-kpi-label' }, state.mode === 'expected' ? 'Expected Attempts' : 'Base Attempts'),
      h('div', { class: 'pf-kpi-value' }, plan.totalAttempts.toFixed(plan.totalAttempts % 1 === 0 ? 0 : 1)),
      h('div', { class: 'pf-kpi-sub' }, state.mode === 'expected' ? 'with pity & 30% refund' : 'zero-fail minimum'),
    ),
    h('div', { class: 'pf-kpi' },
      h('div', { class: 'pf-kpi-label' }, 'Bag Readiness'),
      h('div', { class: 'pf-kpi-value' }, `${readyPct}%`),
      h('div', { class: 'pf-kpi-sub' }, `${missingEntries.length} of ${plan.entries.length} still short`),
    ),
    h('div', { class: 'pf-kpi' },
      h('div', { class: 'pf-kpi-label' }, 'Biomes to Farm'),
      h('div', { class: 'pf-kpi-value' }, String(biomesNeeded)),
      h('div', { class: 'pf-kpi-sub' }, biomesNeeded > 0 ? 'open Route tab →' : 'ready to upgrade'),
    ),
  );

  const visible = state.hideDone ? missingEntries : plan.entries;

  const matsSection = h('section', { class: 'a-card' },
    h('div', { class: 'pf-section-title' },
      h('span', {}, `Materials Required (${visible.length})`),
      h('span', { class: 'pf-muted' }, 'Click any card to inspect where it drops & every step it feeds'),
    ),
    visible.length === 0
      ? h('p', { class: 'pf-muted' }, plan.entries.length === 0 ? 'Raise a target tier, level, or awakening rank above to calculate costs.' : 'You already own everything needed for this plan!')
      : h('div', { class: 'pf-mat-list' },
          ...visible.map(m => {
            const pct = m.needed > 0 ? Math.min(100, Math.round((m.owned / m.needed) * 100)) : 100;
            return h('div', {
              class: `pf-mat-card ${m.done ? 'is-done' : ''}`,
              onclick: () => openMaterialModal(m.slug),
            },
              h('div', { class: 'pf-mat-head' },
                h('span', { class: 'pf-mat-name' }, m.name),
                h('span', { class: 'pf-mat-qty' }, m.done ? `✓ ${fmtNum(m.needed)}` : `${fmtNum(m.missing)} short`),
              ),
              h('div', { class: `pf-bar ${m.done ? 'is-done' : ''}` }, h('i', { style: `width:${pct}%` })),
              h('div', { class: 'pf-mat-meta' },
                h('span', {}, m.sourceBiome ? `${m.sourceBiome} · ${m.sourceMonster}` : m.type.replace('_', ' ')),
                h('span', {}, `${fmtNum(m.owned)} / ${fmtNum(m.needed)}`),
              ),
            );
          }),
        ),
  );

  const stepFold = fold(
    `Step-by-step breakdown (${plan.allSteps.length} steps)`,
    plan.allSteps.length === 0
      ? note('No steps in the selected range.')
      : h('div', { class: 'pf-step-table-wrap' },
          h('table', { class: 'pf-table' },
            h('thead', {}, h('tr', {}, h('th', {}, 'Step'), h('th', {}, 'Fail'), h('th', {}, 'Exp. Tries'), h('th', {}, 'Materials'))),
            h('tbody', {}, ...plan.allSteps.slice(0, 120).map(st =>
              h('tr', {},
                h('td', {}, st.label),
                h('td', {}, `${Math.round(st.fail * 100)}%`),
                h('td', {}, st.attempts.toFixed(st.attempts === 1 ? 0 : 2)),
                h('td', {},
                  h('div', { style: 'display:flex;flex-wrap:wrap;gap:4px' },
                    ...Object.entries(st.mats).map(([slug, q]) => {
                      const name = PF_DATA.materials[slug]?.name || slug;
                      const amt = Math.ceil(q * st.factor);
                      return h('button', { class: 'pf-chip', onclick: () => openMaterialModal(slug) }, `${name} ×${fmtNum(amt)}`);
                    }),
                  ),
                ),
              ),
            )),
          ),
          plan.allSteps.length > 120 ? h('p', { class: 'pf-muted', style: 'margin-top:8px' }, `Showing first 120 of ${plan.allSteps.length} steps.`) : null,
        ),
    { note: 'Exact per-step mats, fail %, and expected tries' },
  );

  return h('div', { class: 'a-stack' }, controls, summary, matsSection, stepFold);
}

function renderRoute(plan) {
  const missingMonsterMats = plan.entries.filter(e => !e.done && e.sourceBiome);
  const nonBiomeShort = plan.entries.filter(e => !e.done && !e.sourceBiome);

  // Group by biome -> monster
  const byBiome = new Map();
  for (const m of missingMonsterMats) {
    if (!byBiome.has(m.sourceBiome)) byBiome.set(m.sourceBiome, { biome: m.sourceBiome, monsters: new Map(), totalMissing: 0, matCount: 0, stepScore: 0 });
    const b = byBiome.get(m.sourceBiome);
    b.totalMissing += m.missing;
    b.matCount++;
    b.stepScore += m.stepCount;
    const mon = m.sourceMonster || 'Unknown';
    if (!b.monsters.has(mon)) b.monsters.set(mon, []);
    b.monsters.get(mon).push(m);
  }

  // Sort biomes by overlap value (distinct needed mats, then step overlap, then total missing)
  const biomes = Array.from(byBiome.values()).sort((a, b) => {
    if (b.matCount !== a.matCount) return b.matCount - a.matCount;
    if (b.stepScore !== a.stepScore) return b.stepScore - a.stepScore;
    return b.totalMissing - a.totalMissing;
  });

  const copyChecklist = async () => {
    const lines = ['# Pathfinder Farming Route'];
    for (const b of biomes) {
      lines.push(`\n## ${b.biome} (${b.matCount} mats needed)`);
      for (const [mon, list] of b.monsters.entries()) {
        lines.push(`- **${mon}**: ${list.map(x => `${x.name} (${fmtNum(x.missing)} short)`).join(', ')}`);
      }
    }
    if (nonBiomeShort.length) {
      lines.push('\n## Salvage / Essence / Stones');
      for (const m of nonBiomeShort) lines.push(`- ${m.name}: ${fmtNum(m.missing)} short`);
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      alert('Farming route copied to clipboard.');
    } catch {
      prompt('Copy farming route:', lines.join('\n'));
    }
  };

  return h('div', { class: 'a-stack' },
    h('section', { class: 'a-card' },
      h('div', { class: 'pf-section-title' },
        h('span', {}, `Recommended Farming Route (${biomes.length} biomes)`),
        h('button', { class: 'pf-btn pf-btn-sm pf-btn-accent', onclick: copyChecklist }, 'Copy route'),
      ),
      h('p', { class: 'pf-muted', style: 'margin-top:0' },
        'Sorted by highest overlap first — biomes covering the most missing materials and upgrade steps sit at the top.',
      ),
      biomes.length === 0
        ? h('p', { class: 'pf-muted' }, 'No monster materials are short for your current plan. Raise a target in Planner or clear your owned bag to generate a route.')
        : h('div', {}, ...biomes.map((b, idx) =>
            h('div', { class: 'pf-biome-card' },
              h('div', { class: 'pf-biome-head' },
                h('div', { class: 'pf-biome-title' }, `${idx + 1}. ${b.biome}`),
                h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap' },
                  h('span', { class: 'pf-badge pf-badge-accent' }, `${b.matCount} mat${b.matCount === 1 ? '' : 's'}`),
                  h('span', { class: 'pf-badge' }, `${fmtNum(b.totalMissing)} total needed`),
                ),
              ),
              ...Array.from(b.monsters.entries()).map(([mon, list]) =>
                h('div', { class: 'pf-monster-row' },
                  h('strong', {}, mon),
                  h('div', { style: 'display:flex;flex-wrap:wrap;gap:5px' },
                    ...list.map(m => h('button', {
                      class: 'pf-chip',
                      onclick: () => openMaterialModal(m.slug),
                    }, `${m.name} · ${fmtNum(m.missing)} short`)),
                  ),
                ),
              ),
            ),
          )),
    ),
    nonBiomeShort.length > 0
      ? h('section', { class: 'a-card' },
          h('div', { class: 'pf-section-title' }, 'Fragments, Essences & Stones (non-biome)'),
          h('div', { class: 'pf-mat-list' },
            ...nonBiomeShort.map(m =>
              h('div', { class: 'pf-mat-card', onclick: () => openMaterialModal(m.slug) },
                h('div', { class: 'pf-mat-head' },
                  h('span', { class: 'pf-mat-name' }, m.name),
                  h('span', { class: 'pf-mat-qty' }, `${fmtNum(m.missing)} short`),
                ),
                h('div', { class: 'pf-mat-meta' },
                  h('span', {}, m.type.replace('_', ' ')),
                  h('span', {}, `${fmtNum(m.owned)} / ${fmtNum(m.needed)}`),
                ),
              ),
            ),
          ),
        )
      : null,
  );
}

function renderLookup() {
  const q = state.lookupQuery.trim().toLowerCase();
  const typeFilter = state.lookupType;

  const list = Object.entries(PF_DATA.materials)
    .map(([slug, meta]) => ({
      slug,
      ...meta,
      useCount: (USAGE_INDEX[slug] || []).length,
    }))
    .filter(m => {
      if (typeFilter !== 'all' && m.type !== typeFilter) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q)
        || m.sourceBiome.toLowerCase().includes(q)
        || m.sourceMonster.toLowerCase().includes(q)
        || m.slug.toLowerCase().includes(q);
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  return h('section', { class: 'a-card a-stack' },
    h('div', { class: 'pf-grid-2' },
      h('div', { class: 'pf-field' },
        h('label', {}, 'Search material, biome, or monster'),
        h('input', {
          class: 'pf-input',
          type: 'search',
          placeholder: 'e.g. Hydra Scale, Murky Depths, Mithril…',
          value: state.lookupQuery,
          oninput: e => { state.lookupQuery = e.target.value; persist(); renderLookupListOnly(); },
        }),
      ),
      h('div', { class: 'pf-field' },
        h('label', {}, 'Type'),
        h('select', {
          class: 'pf-select',
          onchange: e => { state.lookupType = e.target.value; persist(); render(); },
        },
          h('option', { value: 'all', selected: typeFilter === 'all' }, 'All 79 materials'),
          h('option', { value: 'monster_material', selected: typeFilter === 'monster_material' }, 'Monster materials (60)'),
          h('option', { value: 'fragment', selected: typeFilter === 'fragment' }, 'Fragments (6)'),
          h('option', { value: 'essence', selected: typeFilter === 'essence' }, 'Essences (5)'),
          h('option', { value: 'stone', selected: typeFilter === 'stone' }, 'Stones & Catalysts (8)'),
        ),
      ),
    ),
    h('div', { id: 'pf-lookup-results', class: 'pf-mat-list' }, ...buildLookupCards(list)),
  );
}

function buildLookupCards(list) {
  return list.map(m =>
    h('div', { class: 'pf-mat-card', onclick: () => openMaterialModal(m.slug) },
      h('div', { class: 'pf-mat-head' },
        h('span', { class: 'pf-mat-name' }, m.name),
        h('span', { class: 'pf-badge' }, `${m.useCount} steps`),
      ),
      h('div', { class: 'pf-mat-meta' },
        h('span', {}, m.sourceBiome ? `${m.sourceBiome} · ${m.sourceMonster}` : m.type.replace('_', ' ')),
        h('span', {}, `Bag: ${fmtNum(state.owned[m.slug] || 0)}`),
      ),
    ),
  );
}

function renderLookupListOnly() {
  const container = document.getElementById('pf-lookup-results');
  if (!container) return render();
  const q = state.lookupQuery.trim().toLowerCase();
  const typeFilter = state.lookupType;
  const list = Object.entries(PF_DATA.materials)
    .map(([slug, meta]) => ({ slug, ...meta, useCount: (USAGE_INDEX[slug] || []).length }))
    .filter(m => {
      if (typeFilter !== 'all' && m.type !== typeFilter) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q)
        || m.sourceBiome.toLowerCase().includes(q)
        || m.sourceMonster.toLowerCase().includes(q)
        || m.slug.toLowerCase().includes(q);
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  container.replaceChildren(...buildLookupCards(list));
}

// ------------------------------------------------------------
// Main render loop
// ------------------------------------------------------------
function render() {
  const plan = aggregatePlan();
  const missingCount = plan.entries.filter(e => !e.done).length;

  const topbar = h('div', { class: 'pf-topbar' },
    h('div', { class: 'pf-tabs' },
      h('button', { class: `pf-tab ${state.tab === 'planner' ? 'is-active' : ''}`, onclick: () => { state.tab = 'planner'; persist(); render(); } }, 'Planner'),
      h('button', { class: `pf-tab ${state.tab === 'route' ? 'is-active' : ''}`, onclick: () => { state.tab = 'route'; persist(); render(); } }, `Route${missingCount ? ` (${missingCount})` : ''}`),
      h('button', { class: `pf-tab ${state.tab === 'lookup' ? 'is-active' : ''}`, onclick: () => { state.tab = 'lookup'; persist(); render(); } }, 'Lookup'),
    ),
    h('div', { class: 'pf-top-actions' },
      h('button', { class: 'pf-btn pf-btn-accent', onclick: openImportModal }, 'Import JSON'),
      h('button', { class: 'pf-btn', onclick: () => {
        state.slots = defaultSlots();
        state.owned = {};
        state.lastImportMeta = null;
        persist();
        render();
      } }, 'Reset'),
    ),
  );

  const importNotice = state.lastImportMeta
    ? h('div', { class: 'pf-muted', style: 'margin-top:-6px' },
        `Live state loaded (${state.lastImportMeta.slots} slots, ${state.lastImportMeta.mats} materials) · ${state.lastImportMeta.at}`,
      )
    : null;

  const bodyView = state.tab === 'planner'
    ? renderPlanner(plan)
    : state.tab === 'route'
      ? renderRoute(plan)
      : renderLookup();

  const dataFold = fold(
    'Data & accuracy notes',
    note(
      'Gold costs are intentionally excluded. Monster materials, fragments, essences, and failure rates match live Season 3 /api/forge/options captures (T3 & T4 verified 100% match against the cached recipe graph, 2026-12-22). Pity-adjusted mode applies S3 pity_step = 1 − failure_chance and fail_refund_pct = 0.30. Awakening ranks 1–30 are carried from the verified recipe snapshot and will be updated once live S3 Awakening costs are captured.',
    ),
    { note: 'S3 verified + pity/refund math' },
  );

  root.replaceChildren(topbar, ...(importNotice ? [importNotice] : []), bodyView, dataFold);
}

render();
