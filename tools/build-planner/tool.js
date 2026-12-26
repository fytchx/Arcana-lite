// ============================================================
// Arcana Lite — Unified Season 3 Build Planner v3 (Compact Mobile)
// - Slim header with compact Share / Import button
// - 5 icon-only class buttons in a single neat row
// - 3 spec tabs per class (one tree visible at a time)
// - Infinite points in Class Skills while enforcing all in-game
//   tier gates, prerequisites, and 1-Ultimate-per-tree rules
// - Floating popup positioned above the tapped skill with -1/+1/Max
// - Double-tap to add +1, plus Undo and Reset All
// - Local auto-save + compact v2 #b2= sharing (with legacy #b=, JSON, c2/m2 import)
// ============================================================
import { mountPage, openOverlay } from '../../core/shell.js';
import { h, icon, store, sessionStore } from '../../core/ui.js';
import {
  CLASS_ORDER,
  MAX_NOTES_BYTES,
  chapterPointsSpent,
  emptyMapState,
  emptySkillsState,
  hasMapData,
  hasNotesData,
  hasSkillsData,
  mapPointsSpent,
  mergeImportedBuild,
  minLevelForSkills,
  sanitizeMap,
  sanitizeNotes,
  sanitizeOptionalSection,
  sanitizeSkills,
  serializeMap,
  serializeSkills,
  skillsPointsSpent,
} from './schema.js';
import { renderPetTab, renderEquipmentTab, emptyPetTeam, sanitizePetTeam, emptyTrinketLoadout, sanitizeTrinketLoadout, hasPetTeamData, hasTrinketData, hasGearData, sanitizeGear } from './pets-trinkets.js';
import {
  buildJsonV2Payload,
  decodeShareInput,
  encodeMapM2,
  encodeSkillsC2,
  encodeV2Link,
} from './share.js';

const LOCAL_SKILL_ART = '../../assets/skills/';
const LOCAL_SEASON_ART = '../../assets/season/';
const SKILL_ART_BASE = 'https://idlearc.com/static/images/classes/skills/';
const SEASON_ART_BASE = 'https://idlearc.com/static/images/season/';
const STORAGE_KEY = 'build-planner-v2';

const POWER_EFFECT_LABELS = {
  pt_attack: 'Attack Damage',
  pt_pet: 'Pet Damage',
  pt_retaliation: 'Retaliation',
  crossing_attack: 'Attack Damage',
  crossing_pet: 'Pet Damage',
  crossing_retaliation: 'Retaliation',
  crossing_area: 'Area Damage',
  crossing_focus: 'Focus Damage',
  crossing_double: 'Double Damage',
  crossing_crit_damage: 'Crit Damage',
  crossing_drops: 'Item Drops',
  crossing_eggs: 'Eggs',
  crossing_gold: 'Gold',
  crossing_life: 'Life',
  crossing_max_hp: 'Max HP',
  crossing_pack_extra: 'Pack Extra',
  crossing_pack_rarity: 'Pack Rarity',
  crossing_rubies: 'Rubies',
  crossing_xp: 'XP',
};

const FACE_COLORS = {
  attack: '#f87171',
  pet: '#4ade80',
  retaliation: '#60a5fa',
  harmony: '#c084fc',
};

const STAT_COLORS = {
  attack_damage_flat: '#f87171',
  attack_damage_percent: '#ef4444',
  pet_damage_flat: '#4ade80',
  pet_damage_percent: '#22c55e',
  defense: '#60a5fa',
  defense_percent: '#3b82f6',
  crit_chance: '#fbbf24',
  crit_damage: '#f59e0b',
  double_hit_chance: '#fb923c',
  double_damage_chance: '#f97316',
  max_hp_flat: '#f472b6',
  max_hp_percent: '#ec4899',
  life_on_hit: '#fb7185',
  life_on_kill: '#e11d48',
  gold_gain: '#facc15',
  exp_gain: '#38bdf8',
  item_drop_chance: '#a78bfa',
  material_drop_chance: '#818cf8',
  strength: '#fca5a5',
  dexterity: '#86efac',
  intelligence: '#93c5fd',
  area_damage_pct: '#2dd4bf',
};

const FLAT_STATS = new Set([
  'attack_damage_flat', 'pet_damage_flat', 'defense',
  'max_hp_flat', 'life_on_hit', 'life_on_kill',
  'strength', 'dexterity', 'intelligence',
]);

function skillImg(skill, clsName) {
  const el = h('img', {
    class: clsName,
    src: `${LOCAL_SKILL_ART}${skill.image}`,
    alt: skill.name,
    loading: 'lazy',
    decoding: 'async',
  });
  let triedRemote = false;
  el.addEventListener('error', () => {
    if (!triedRemote) {
      triedRemote = true;
      el.src = `${SKILL_ART_BASE}${skill.image}`;
    } else {
      el.style.visibility = 'hidden';
    }
  });
  return el;
}

function seasonImg(artName, clsName, alt = '') {
  const el = h('img', {
    class: clsName,
    src: `${LOCAL_SEASON_ART}${artName}.webp`,
    alt,
    loading: 'lazy',
    decoding: 'async',
  });
  let triedRemote = false;
  el.addEventListener('error', () => {
    if (!triedRemote) {
      triedRemote = true;
      el.src = `${SEASON_ART_BASE}${artName}.webp`;
    } else {
      el.style.display = 'none';
    }
  });
  return el;
}

async function loadData() {
  const [csRes, smRes, petsRes, trinketsRes, itemsRes] = await Promise.all([
    fetch('../../data/class-skills-s3.json'),
    fetch('../../data/star-map-v18.json'),
    fetch('../../data/pets-codex-s3.json'),
    fetch('../../data/trinkets-codex-s3.json'),
    fetch('../../data/items-codex-s3.json'),
  ]);
  if (![csRes, smRes, petsRes, trinketsRes].every(r => r.ok)) throw new Error('Failed to load Season 3 planner data.');
  const [cs, sm, petsData, trinketsData] = await Promise.all([csRes.json(), smRes.json(), petsRes.json(), trinketsRes.json()]);
  // Item list is optional: the planner still works without it (gear slots just stay empty).
  const itemsData = itemsRes.ok ? await itemsRes.json().catch(() => null) : null;
  return { cs, sm, petsData, trinketsData, itemsData };
}

function getChapterPlan(ms, idx) {
  if (!ms.plan[idx]) {
    ms.plan[idx] = { stars: [], beacons: [], power: '' };
  }
  return ms.plan[idx];
}

function formatStatName(sm, key) {
  const base = sm.labels[key] || key.replace(/_/g, ' ');
  return FLAT_STATS.has(key) ? base : `${base} %`;
}

function formatPowerEffect(effects = {}) {
  return Object.entries(effects)
    .map(([k, v]) => `${v > 0 ? '+' : ''}${v}% ${POWER_EFFECT_LABELS[k] || k}`)
    .join(' · ');
}

// Legacy & v2 share encoders/decoders live in ./share.js

function formatSkillLine(skill, rank) {
  let out = skill.line || '';
  const letters = ['a', 'b', 'c', 'd'];
  (skill.numbers || []).forEach((num, idx) => {
    let val = 0;
    if (Array.isArray(num.ranks)) {
      val = rank > 0 ? (num.ranks[Math.min(rank, num.ranks.length) - 1] ?? 0) : num.ranks[0];
    } else if (typeof num.per_rank === 'number') {
      val = num.per_rank * (rank > 0 ? rank : 1);
      if (typeof num.limit === 'number' && val > num.limit) val = num.limit;
    }
    const disp = Number.isInteger(val) ? String(val) : val.toFixed(1).replace(/\.0$/, '');
    out = out.replace(`{${letters[idx]}}`, disp);
  });
  return out;
}

function skillCapInfo(cs, sk, r, bonus) {
  if (sk.ultimate || !r) return null;
  const eff = r + bonus;
  const nums = sk.numbers || [];
  let minCapRank = Infinity;
  let hasUncapped = false;
  let capCount = 0;
  for (const n of nums) {
    let lim = null;
    let base = 0;
    if (typeof n.limit === 'number' && typeof n.per_rank === 'number') {
      lim = n.limit;
    } else if (n.shared && cs.limits?.[n.shared] && typeof n.per_rank === 'number') {
      const sh = cs.limits[n.shared];
      lim = sh.per_skill_limit ?? sh.cap;
      base = sh.per_skill_limit ? 0 : (sh.base || 0);
    }
    if (lim !== null) {
      capCount++;
      const req = Math.ceil((lim - base) / n.per_rank);
      if (req < minCapRank) minCapRank = req;
    } else {
      hasUncapped = true;
    }
  }
  if (!capCount || eff < minCapRank) return null;
  const wasteBase = !hasUncapped && eff > minCapRank ? Math.min(r - 1, eff - minCapRank) : 0;
  return { capRank: minCapRank, hasUncapped, wasteBase, isPartial: hasUncapped };
}

function buildApp(root, { cs, sm, petsData, trinketsData, itemsData }) {
  const gearItems = itemsData?.items || [];
  const classIdOf = cls => CLASS_ORDER.indexOf(cls) + 1 || null;
  const hasEquipData = equip => hasTrinketData(equip?.trinkets) || hasGearData(equip?.gear);
  // The planner is a sandbox: work is kept for this tab only (survives a refresh),
  // and the share link is the save. Older builds kept in localStorage are dropped.
  store(STORAGE_KEY).clear();
  const db = sessionStore(STORAGE_KEY);
  const saved = db.get({});

  const state = {
    tab: ['skills', 'map', 'pets', 'trinkets'].includes(saved.tab) ? saved.tab : 'skills',
    skills: emptySkillsState(cs, 'mage'),
    map: emptyMapState(),
    equip: { ...(saved.equip && typeof saved.equip === 'object' ? saved.equip : {}), trinkets: sanitizeTrinketLoadout(trinketsData, saved.equip?.trinkets) },
    pets: sanitizePetTeam(petsData, saved.pets),
    notes: sanitizeNotes(saved.notes),
    notice: null,
    exportSkills: true,
    exportMap: true,
    exportNotes: true,
    exportPets: true,
    exportEquip: true,
  };
  // Snapshot of the build as last loaded or exported; anything else is unsaved.
  const buildSnapshot = () => JSON.stringify([serializeSkills(state.skills), serializeMap(state.map), state.equip, sanitizePetTeam(petsData, state.pets), state.notes]);
  let savedSnapshot = typeof saved.savedSnapshot === 'string' ? saved.savedSnapshot : null;
  const isUnsaved = () => buildSnapshot() !== savedSnapshot;
  const markSaved = () => { savedSnapshot = buildSnapshot(); persist(); };
  window.addEventListener('beforeunload', event => {
    if (!isUnsaved()) return;
    event.preventDefault();
    event.returnValue = 'Your build will be lost. Copy your Share link first to keep it.';
  });
  function resetBuild() {
    if (!window.confirm('Reset the whole build? Skills, Star Board, Pets and Equipment all go back to empty.')) return;
    const keepClass = state.skills.cls || 'mage';
    try { state.skills = emptySkillsState(cs, keepClass); } catch { state.skills = emptySkillsState(cs, 'mage'); }
    state.map = emptyMapState();
    state.equip = { trinkets: emptyTrinketLoadout(trinketsData), gear: {} };
    state.pets = emptyPetTeam(petsData);
    state.notes = sanitizeNotes(null);
    savedSnapshot = buildSnapshot();
    state.notice = 'Build reset.';
    persist();
    render();
  }

  try {
    if (saved.skills) state.skills = sanitizeSkills(cs, saved.skills);
  } catch { /* fallback to default skills */ }
  try {
    if (saved.map) state.map = sanitizeMap(sm, saved.map);
  } catch { /* fallback to default map */ }
  if (savedSnapshot === null) savedSnapshot = buildSnapshot();

  function persist() {
    db.set({
      tab: state.tab,
      skills: serializeSkills(state.skills),
      map: serializeMap(state.map),
      equip: state.equip,
      pets: sanitizePetTeam(petsData, state.pets),
      notes: state.notes,
      savedSnapshot,
    });
  }

  let activePopEl = null;

  function removePopup() {
    if (activePopEl) {
      activePopEl.remove();
      activePopEl = null;
    }
  }

  // Close popup when tapping outside
  document.addEventListener('click', (e) => {
    if (!state.skills.popupOpen || !activePopEl) return;
    if (activePopEl.contains(e.target)) return;
    if (e.target.closest?.('.bp-skill')) return;
    state.skills.popupOpen = false;
    removePopup();
  });

  function findSkillById(ss, id) {
    const clsObj = cs.classes[ss.cls];
    for (let ti = 0; ti < clsObj.trees.length; ti++) {
      const sk = clsObj.trees[ti].skills.find(s => s.id === id);
      if (sk) return { skill: sk, treeIndex: ti, tree: clsObj.trees[ti] };
    }
    return null;
  }

  function treePointsBelow(ss, tree, tier) {
    return tree.skills
      .filter(s => s.tier < tier)
      .reduce((sum, s) => sum + (ss.ranks[s.id] || 0), 0);
  }

  function canAddSkillPoint(ss, skill, tree) {
    const cur = ss.ranks[skill.id] || 0;
    if (cur >= skill.max) return 'Maxed';
    if (treePointsBelow(ss, tree, skill.tier) < skill.gate) return `Needs ${skill.gate} points in lower tiers`;
    for (const reqId of (skill.needs || [])) {
      if ((ss.ranks[reqId] || 0) < 1) {
        const req = tree.skills.find(s => s.id === reqId);
        return `Needs ${req ? req.name : reqId}`;
      }
    }
    if (skill.ultimate) {
      const otherUlt = tree.skills.find(s => s.ultimate && s.id !== skill.id && (ss.ranks[s.id] || 0) > 0);
      if (otherUlt) return `1 Ultimate per tree (${otherUlt.name})`;
    }
    return null;
  }

  function tryAddSkill(skill, tree, delta) {
    const ss = state.skills;
    const cur = ss.ranks[skill.id] || 0;
    if (delta > 0) {
      if (canAddSkillPoint(ss, skill, tree)) return;
      ss.history.push({ ...ss.ranks });
      ss.ranks[skill.id] = cur + 1;
    } else if (delta < 0 && cur > 0) {
      ss.history.push({ ...ss.ranks });
      if (cur - 1 === 0) delete ss.ranks[skill.id];
      else ss.ranks[skill.id] = cur - 1;
    }
    render();
  }

  function showSkillPopup() {
    removePopup();
    if (state.tab !== 'skills' || !state.skills.popupOpen || !state.skills.selectedSkill) return;
    const anchor = root.querySelector(`[data-skill-id="${state.skills.selectedSkill}"]`);
    const found = findSkillById(state.skills, state.skills.selectedSkill);
    if (!anchor || !found) return;

    const { skill: sk, tree } = found;
    const ss = state.skills;
    const r = ss.ranks[sk.id] || 0;
    const effBonus = (r > 0 && !sk.ultimate && ss.bonus > 0) ? ss.bonus : 0;
    const effRank = r + effBonus;
    const addErr = canAddSkillPoint(ss, sk, tree);

    const pop = h('div', { class: 'bp-pop', role: 'dialog' },
      h('div', { class: 'bp-pop-head' },
        skillImg(sk, 'bp-pop-ic'),
        h('div', { class: 'bp-pop-meta' },
          h('strong', {}, sk.name),
          h('small', {}, `${tree.name} · ${sk.ultimate ? 'Ultimate' : `T${sk.tier}`} · ${r}/${sk.max}`)),
        h('button', {
          type: 'button', class: 'bp-pop-close', 'aria-label': 'Close',
          onclick: () => { ss.popupOpen = false; removePopup(); },
        }, '×')),
      effBonus ? h('div', { class: 'bp-pop-bonus' }, `+${effBonus} bonus ranks · counts as ${effRank}`) : null,
      (() => {
        const cap = skillCapInfo(cs, sk, r, effBonus);
        if (!cap) return null;
        if (cap.wasteBase > 0) {
          return h('div', { class: 'bp-pop-cap is-waste' }, `⚠ Cap hit at rank ${cap.capRank} — ${cap.wasteBase} pt${cap.wasteBase > 1 ? 's' : ''} wasted`);
        }
        return h('div', { class: 'bp-pop-cap' },
          cap.isPartial
            ? `Capped stat maxed at rank ${cap.capRank} (other stat still scales)`
            : `Capped at rank ${cap.capRank}${effBonus >= cap.capRank - 1 ? ' (1 pt caps it with ACS)' : ''}`);
      })(),
      h('div', { class: 'bp-pop-desc' },
        h('span', { class: 'bp-pop-tag' }, r > 0 ? `Rank ${effRank}` : 'Each rank'),
        formatSkillLine(sk, effRank || 1)),
      addErr && r < sk.max ? h('div', { class: 'bp-pop-warn' }, addErr) : null,
      h('div', { class: 'bp-pop-actions' },
        h('button', { type: 'button', class: 'bp-btn', disabled: r <= 0, onclick: () => tryAddSkill(sk, tree, -1) }, '−1'),
        h('button', { type: 'button', class: 'bp-btn is-primary', disabled: !!addErr, onclick: () => tryAddSkill(sk, tree, 1) }, '+1'),
        h('button', {
          type: 'button', class: 'bp-btn', disabled: !!addErr,
          onclick: () => {
            while (!canAddSkillPoint(ss, sk, tree)) {
              ss.history.push({ ...ss.ranks });
              ss.ranks[sk.id] = (ss.ranks[sk.id] || 0) + 1;
            }
            render();
          },
        }, 'Max')));

    document.body.appendChild(pop);
    activePopEl = pop;

    // Position cleanly above the tapped skill (flip below if near top edge)
    const ar = anchor.getBoundingClientRect();
    const pr = pop.getBoundingClientRect();
    const pad = 10;
    let left = ar.left + ar.width / 2 - pr.width / 2;
    left = Math.max(pad, Math.min(window.innerWidth - pr.width - pad, left));
    let top = ar.top - pr.height - 8;
    if (top < pad) {
      top = Math.min(window.innerHeight - pr.height - pad, ar.bottom + 8);
    }
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }

  function computeStarTotals() {
    const totals = {};
    const powerTotals = {};
    for (const [cStr, p] of Object.entries(state.map.plan)) {
      const c = Number(cStr);
      const ch = sm.chapters[c];
      if (!ch) continue;
      const shape = sm.shapes[ch.shape];
      const chStars = ch.stars[state.map.pack ? 1 : 0];
      const beaconSet = new Set(p.beacons || []);
      for (const cellIdx of (p.stars || [])) {
        if (beaconSet.has(cellIdx)) continue;
        const statKey = sm.keys[chStars[cellIdx]];
        if (!statKey) continue;
        const base = sm.star_value[statKey]?.[c] ?? 0;
        const doubled = (shape.neighbours[cellIdx] || []).some(n => beaconSet.has(n));
        totals[statKey] = (totals[statKey] || 0) + base * (doubled ? 2 : 1);
      }
      if (p.power && sm.powers[p.power]) {
        for (const [ek, ev] of Object.entries(sm.powers[p.power].effects || {})) {
          powerTotals[ek] = (powerTotals[ek] || 0) + ev;
        }
      }
    }
    return { totals, powerTotals };
  }

  function renderTabs() {
    const sSpent = skillsPointsSpent(state.skills);
    const mSpent = mapPointsSpent(state.map);
    const mk = (id, label, hasData) => h('button', {
      class: 'bp-tab' + (state.tab === id ? ' is-active' : ''),
      type: 'button',
      onclick: () => { state.tab = id; state.skills.popupOpen = false; persist(); render(); },
    }, label, hasData ? h('span', { class: 'bp-tab-dot', title: 'Has data' }) : null);
    return h('div', { class: 'bp-tabs' },
      mk('skills', 'Skills', sSpent > 0),
      mk('map', 'Star Board', mSpent > 0),
      mk('pets', 'Pets', hasPetTeamData(state.pets)),
      mk('trinkets', 'Equipment', hasEquipData(state.equip)));
  }

  function renderSkillsTab() {
    const ss = state.skills;
    const spent = skillsPointsSpent(ss);
    const clsObj = cs.classes[ss.cls];
    const order = CLASS_ORDER.filter(k => cs.classes[k]);

    // Neat single row: icon ONLY (no text)
    const clsBtns = h('div', { class: 'bp-classes' },
      ...order.map(k => h('button', {
        type: 'button',
        class: 'bp-cls-btn' + (ss.cls === k ? ' is-active' : ''),
        title: cs.classes[k].name,
        'aria-label': cs.classes[k].name,
        onclick: () => {
          state.skills = { ...emptySkillsState(cs, k), bonus: ss.bonus };
          render();
        },
      }, icon(`classes/class-${k}`))));

    // Ultra-compact control bar: +All Skills, Undo, Reset All, ∞ pts spent
    const bar = h('div', { class: 'bp-bar' },
      h('label', { class: 'bp-field' }, '+All',
        h('input', {
          type: 'number', min: 0, max: 50, value: ss.bonus,
          onchange: (e) => {
            ss.bonus = Math.max(0, Math.min(50, parseInt(e.target.value, 10) || 0));
            render();
          },
        })),
      h('button', {
        type: 'button', class: 'bp-btn', disabled: !ss.history.length,
        onclick: () => { ss.ranks = ss.history.pop() || {}; render(); },
      }, 'Undo'),
      h('button', {
        type: 'button', class: 'bp-btn is-danger', disabled: spent === 0,
        onclick: () => {
          ss.history.push({ ...ss.ranks });
          ss.ranks = {};
          ss.popupOpen = false;
          render();
        },
      }, 'Reset All'),
      h('span', { class: 'bp-pill-stat' }, `${spent} pts · ∞`));

    // 3 Spec Tabs (one visible at a time)
    const specTabs = h('div', { class: 'bp-spec-tabs' },
      ...clsObj.trees.map((tree, ti) => {
        const tPts = tree.skills.reduce((a, s) => a + (ss.ranks[s.id] || 0), 0);
        return h('button', {
          type: 'button',
          class: 'bp-spec-tab' + (ss.treeIndex === ti ? ' is-active' : ''),
          onclick: () => { ss.treeIndex = ti; ss.popupOpen = false; render(); },
        }, tree.name, tPts > 0 ? h('span', { class: 'bp-spec-count' }, String(tPts)) : null);
      }));

    const activeTree = clsObj.trees[ss.treeIndex] || clsObj.trees[0];
    const tiers = [1, 2, 3, 4].map(tNum => {
      const tSkills = activeTree.skills.filter(s => s.tier === tNum);
      const gate = tSkills[0]?.gate ?? 0;
      const below = treePointsBelow(ss, activeTree, tNum);
      const met = below >= gate;
      return h('div', { class: 'bp-tier' },
        h('div', { class: 'bp-tier-label' + (met ? ' is-met' : '') },
          h('span', {}, tNum === 4 ? 'Ultimate · 20 pts' : `Tier ${tNum}${gate ? ` · ${gate} pts` : ''}`),
          h('span', {}, gate ? `${below}/${gate}` : 'Open')),
        h('div', { class: 'bp-skills-row' + (tSkills.length === 2 ? ' is-two' : '') },
          ...tSkills.map(sk => {
            const r = ss.ranks[sk.id] || 0;
            const effBonus = (r > 0 && !sk.ultimate && ss.bonus > 0) ? ss.bonus : 0;
            const lockReason = r === 0 ? canAddSkillPoint(ss, sk, activeTree) : null;
            return h('div', { class: 'bp-skill-cell' },
              h('button', {
                type: 'button',
                'data-skill-id': sk.id,
                class: 'bp-skill'
                  + (r > 0 ? ' is-learned' : '')
                  + (sk.ultimate ? ' is-ult' : '')
                  + (ss.selectedSkill === sk.id && ss.popupOpen ? ' is-selected' : '')
                  + (lockReason ? ' is-locked' : ''),
                onclick: (e) => {
                  e.stopPropagation();
                  // Double-tap on same skill adds +1 (keeps popup open)
                  if (ss.selectedSkill === sk.id && ss.popupOpen) {
                    if (!canAddSkillPoint(ss, sk, activeTree)) tryAddSkill(sk, activeTree, 1);
                  } else {
                    ss.selectedSkill = sk.id;
                    ss.popupOpen = true;
                    render();
                  }
                },
              },
                h('div', { class: 'bp-skill-ic-wrap' },
                  skillImg(sk, 'bp-skill-ic'),
                  effBonus ? h('span', { class: 'bp-bonus-pill' }, `+${effBonus}`) : null,
                  (() => {
                    const cap = skillCapInfo(cs, sk, r, effBonus);
                    if (!cap) return null;
                    return h('span', { class: 'bp-cap-pill' + (cap.wasteBase > 0 ? ' is-waste' : '') }, 'CAP');
                  })()),
                h('span', { class: 'bp-rank-pill' }, `${r}/${sk.max}`),
                h('span', { class: 'bp-skill-name' }, sk.name)));
          })));
    });

    const treeWrap = h('div', { class: 'bp-tree-wrap' },
      h('div', { class: 'bp-tree' }, ...tiers));

    const respecNote = spent > 0
      ? h('div', { class: 'bp-respec-line' },
          `Min Lv ${minLevelForSkills(cs, spent)} · Respec: ${spent} / ${spent * 2} / ${spent * 3} Rubies (ML 1 / 50 / 100+)`)
      : h('div', { class: 'bp-respec-line' }, 'Tap a skill for details & +/− · Tap again to +1');

    return h('div', { class: 'bp-root' }, clsBtns, bar, specTabs, treeWrap, respecNote);
  }

  // Build description: always visible, travels with the share link.
  function renderDescription() {
    const bytes = new TextEncoder().encode(state.notes || '').length;
    const counter = h('span', { class: 'bp-notes-count' }, `${bytes}/${MAX_NOTES_BYTES}`);
    return h('section', { class: 'bp-desc' },
      h('label', { class: 'bp-notes-field' },
        h('span', { class: 'bp-notes-label' }, 'Build description', counter),
        h('textarea', {
          class: 'bp-textarea bp-notes-input',
          rows: 4,
          placeholder: "Share your build's ideal drop bonuses, item affixes, item upgrade priorities, etc.",
          value: state.notes,
          oninput: (e) => {
            state.notes = sanitizeNotes(e.target.value);
            if (e.target.value !== state.notes) e.target.value = state.notes;
            counter.textContent = `${new TextEncoder().encode(state.notes).length}/${MAX_NOTES_BYTES}`;
            if (state.notes.length > 0 && !state.exportNotes) state.exportNotes = true;
            persist();
          },
        })));
  }

  function renderPetsTab() {
    return renderPetTab(h, petsData, state.pets, next => { state.pets = next; persist(); render(); });
  }

  function renderTrinketsTab() {
    return renderEquipmentTab(h, icon, trinketsData, state.equip.trinkets, next => { state.equip = { ...state.equip, trinkets: next }; persist(); render(); }, render, {
      items: gearItems,
      classId: classIdOf(state.skills.cls),
      picks: state.equip.gear || {},
      onChange: next => { state.equip = { ...state.equip, gear: next }; persist(); render(); },
    });
  }

  function renderMapTab() {
    const ms = state.map;
    const chIdx = ms.chapter;
    const ch = sm.chapters[chIdx];
    const shape = sm.shapes[ch.shape];
    const chStars = ch.stars[ms.pack ? 1 : 0];
    const p = getChapterPlan(ms, chIdx);
    const starSet = new Set(p.stars);
    const beaconSet = new Set(p.beacons);

    const totalSpent = mapPointsSpent(ms);
    const rem = ms.level - totalSpent;
    const chSpent = chapterPointsSpent(ms, chIdx);

    const bar = h('div', { class: 'bp-bar' },
      h('label', { class: 'bp-field' }, 'Lv',
        h('input', {
          type: 'number', min: 1, max: sm.max_level || 2000, value: ms.level,
          onchange: (e) => { ms.level = Math.max(1, parseInt(e.target.value, 10) || 1); render(); },
        })),
      h('label', { class: 'bp-field' }, 'Ch',
        h('select', {
          value: String(chIdx),
          onchange: (e) => { ms.chapter = parseInt(e.target.value, 10) || 0; ms.selectedCell = 0; render(); },
        }, ...sm.chapters.map((_, i) => h('option', { value: String(i), selected: i === chIdx }, `Ch ${i + 1}${chapterPointsSpent(ms, i) ? ` (${chapterPointsSpent(ms, i)})` : ''}`)))),
      h('label', { class: 'bp-field' }, 'Face',
        h('select', {
          value: ms.face,
          onchange: (e) => { ms.face = e.target.value; render(); },
        }, ...sm.faces.map(f => h('option', { value: f, selected: f === ms.face }, f[0].toUpperCase() + f.slice(1))))),
      h('button', {
        type: 'button', class: 'bp-btn' + (ms.pack ? ' is-active' : ''),
        onclick: () => { ms.pack = ms.pack ? 0 : 1; render(); },
      }, ms.pack ? 'Pack' : 'Solo'),
      h('button', {
        type: 'button', class: 'bp-btn' + (ms.beaconMode ? ' is-warn' : ''),
        onclick: () => { ms.beaconMode = !ms.beaconMode; render(); },
      }, ms.beaconMode ? 'Beacon ON' : `B ${p.beacons.length}/3`),
      h('span', { class: 'bp-pill-stat' }, `${rem} left`));

    const padX = 28;
    const padY = 26;
    const stepX = 38;
    const stepY = 40;
    let maxRow = 0;
    let maxCol = 0;
    for (const [r, c] of shape.cells) {
      if (r > maxRow) maxRow = r;
      if (c > maxCol) maxCol = c;
    }
    const W = maxCol * stepX + padX * 2;
    const H = maxRow * stepY + padY * 2;
    const pos = (i) => {
      const [r, c] = shape.cells[i];
      return { x: padX + c * stepX, y: H - padY - r * stepY };
    };

    const svgNS = 'http://www.w3.org/2000/svg';
    const xlinkNS = 'http://www.w3.org/1999/xlink';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'bp-map-svg');

    const defs = document.createElementNS(svgNS, 'defs');
    const clip = document.createElementNS(svgNS, 'clipPath');
    clip.setAttribute('id', 'bp-node-clip');
    clip.setAttribute('clipPathUnits', 'objectBoundingBox');
    const cc = document.createElementNS(svgNS, 'circle');
    cc.setAttribute('cx', '0.5'); cc.setAttribute('cy', '0.5'); cc.setAttribute('r', '0.5');
    clip.appendChild(cc);
    defs.appendChild(clip);
    svg.appendChild(defs);

    const drawn = new Set();
    for (let i = 0; i < shape.cells.length; i++) {
      const a = pos(i);
      for (const j of (shape.neighbours[i] || [])) {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (drawn.has(key)) continue;
        drawn.add(key);
        const b = pos(j);
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', a.x); line.setAttribute('y1', a.y);
        line.setAttribute('x2', b.x); line.setAttribute('y2', b.y);
        line.setAttribute('class', 'bp-edge' + (starSet.has(i) && starSet.has(j) ? ' is-lit' : ''));
        svg.appendChild(line);
      }
    }

    for (let i = 0; i < shape.cells.length; i++) {
      const { x, y } = pos(i);
      const statKey = sm.keys[chStars[i]];
      const artSlug = sm.art?.[statKey];
      const color = STAT_COLORS[statKey] || '#94a3b8';
      const isLit = starSet.has(i);
      const isBeacon = beaconSet.has(i);
      const isSel = ms.selectedCell === i;
      const isDoubled = isLit && !isBeacon && (shape.neighbours[i] || []).some(n => beaconSet.has(n));

      const g = document.createElementNS(svgNS, 'g');
      g.setAttribute('class', 'bp-node');
      g.addEventListener('click', () => {
        ms.selectedCell = i;
        if (ms.beaconMode) {
          if (isBeacon) p.beacons = p.beacons.filter(x => x !== i);
          else {
            const touchesBeacon = (shape.neighbours[i] || []).some(n => beaconSet.has(n));
            if (!touchesBeacon && p.beacons.length < (sm.beacons_per_chapter || 3)) {
              p.beacons.push(i);
              if (!starSet.has(i)) p.stars.push(i);
            }
          }
        } else if (isLit) {
          p.stars = p.stars.filter(x => x !== i);
          p.beacons = p.beacons.filter(x => x !== i);
        } else {
          p.stars.push(i);
        }
        render();
      });

      if (isBeacon) {
        const halo = document.createElementNS(svgNS, 'circle');
        halo.setAttribute('cx', x); halo.setAttribute('cy', y); halo.setAttribute('r', 18);
        halo.setAttribute('fill', 'rgba(251,191,36,0.12)'); halo.setAttribute('stroke', '#fbbf24');
        halo.setAttribute('stroke-width', '2'); halo.setAttribute('stroke-dasharray', '4 3');
        g.appendChild(halo);
      }
      if (isDoubled) {
        const ring = document.createElementNS(svgNS, 'circle');
        ring.setAttribute('cx', x); ring.setAttribute('cy', y); ring.setAttribute('r', 16.5);
        ring.setAttribute('fill', 'rgba(251,191,36,0.2)'); ring.setAttribute('stroke', '#fde047');
        ring.setAttribute('stroke-width', '1.8');
        g.appendChild(ring);
      }

      const r = isBeacon ? 13.5 : (isLit ? 12.5 : 10.5);
      const circ = document.createElementNS(svgNS, 'circle');
      circ.setAttribute('cx', x); circ.setAttribute('cy', y); circ.setAttribute('r', r);
      circ.setAttribute('fill', isBeacon ? '#3b2b0a' : (isLit ? '#271e46' : '#141022'));
      circ.setAttribute('stroke', isSel ? '#ffffff' : (isBeacon || isLit ? '#fbbf24' : color));
      circ.setAttribute('stroke-width', isSel ? '2.6' : (isLit || isBeacon ? '2' : '1.3'));
      circ.setAttribute('stroke-opacity', isLit || isBeacon ? '1' : '0.6');
      g.appendChild(circ);

      const imgSlug = isBeacon ? 'beacon' : artSlug;
      if (imgSlug) {
        const img = document.createElementNS(svgNS, 'image');
        const ir = r * 1.45;
        img.setAttribute('x', x - ir / 2); img.setAttribute('y', y - ir / 2);
        img.setAttribute('width', ir); img.setAttribute('height', ir);
        img.setAttribute('opacity', isLit || isBeacon ? '1' : '0.62');
        img.setAttribute('clip-path', 'url(#bp-node-clip)');
        img.setAttributeNS(xlinkNS, 'xlink:href', `${SEASON_ART_BASE}${imgSlug}.webp`);
        img.setAttribute('href', `${SEASON_ART_BASE}${imgSlug}.webp`);
        img.addEventListener('error', () => { img.remove(); }, { once: true });
        g.appendChild(img);
      }
      svg.appendChild(g);
    }

    const rawDeck = ch.deck[ms.pack ? 1 : 0] || [];
    const deckButtons = rawDeck.map(baseKey => {
      const faceKey = `${baseKey}.${ms.face}`;
      const powerKey = sm.powers[faceKey] ? faceKey : baseKey;
      const pow = sm.powers[powerKey];
      if (!pow) return null;
      const active = p.power === powerKey;
      return h('button', {
        type: 'button',
        class: 'bp-power' + (active ? ' is-active' : ''),
        onclick: () => { p.power = active ? '' : powerKey; render(); },
      },
        pow.art ? seasonImg(pow.art, 'bp-power-ic', pow.name) : null,
        h('div', {}, h('strong', {}, pow.name), h('small', {}, formatPowerEffect(pow.effects))));
    }).filter(Boolean);

    const selIdx = Math.min(ms.selectedCell, shape.cells.length - 1);
    const selKey = sm.keys[chStars[selIdx]];
    const selArt = sm.art?.[selKey];
    const selVal = sm.star_value[selKey]?.[chIdx] ?? 0;
    const selDoubled = starSet.has(selIdx) && !beaconSet.has(selIdx) && (shape.neighbours[selIdx] || []).some(n => beaconSet.has(n));

    const inspector = h('div', { class: 'bp-inspector' },
      h('div', { class: 'bp-inspector-head' },
        h('div', { class: 'bp-inspector-title' },
          seasonImg(beaconSet.has(selIdx) ? 'beacon' : (selArt || 'beacon'), 'bp-inspector-ic'),
          h('div', {},
            h('div', {}, h('strong', {}, beaconSet.has(selIdx) ? 'Beacon (2× neighbours)' : formatStatName(sm, selKey))),
            h('small', { style: `color:${FACE_COLORS[ms.face] || '#c4b5fd'}` },
              beaconSet.has(selIdx) ? 'Doubles touching lit stars' : `+${selVal * (selDoubled ? 2 : 1)}${FLAT_STATS.has(selKey) ? '' : '%'}${selDoubled ? ' (2×)' : ''}`))),
        h('button', {
          type: 'button', class: 'bp-btn is-danger', disabled: chSpent === 0 && !p.beacons.length,
          onclick: () => { ms.plan[chIdx] = { stars: [], beacons: [], power: '' }; render(); },
        }, 'Clear Ch')),
      h('div', { class: 'bp-deck' }, ...deckButtons));

    const { totals, powerTotals } = computeStarTotals();
    const totalRows = [
      ...Object.entries(totals).map(([k, v]) => h('div', { class: 'bp-total-row' },
        h('span', { class: 'bp-total-label' }, sm.art?.[k] ? seasonImg(sm.art[k], 'bp-total-ic') : null, formatStatName(sm, k)),
        h('strong', {}, `+${Number.isInteger(v) ? v : v.toFixed(2)}${FLAT_STATS.has(k) ? '' : '%'}`))),
      ...Object.entries(powerTotals).map(([k, v]) => h('div', { class: 'bp-total-row' },
        h('span', {}, POWER_EFFECT_LABELS[k] || k),
        h('strong', { style: 'color:#fbbf24' }, `${v > 0 ? '+' : ''}${v}%`))),
    ];

    return h('div', { class: 'bp-root' },
      bar,
      h('div', { class: 'bp-map-wrap' }, svg),
      inspector,
      totalRows.length ? h('div', { class: 'bp-totals' }, ...totalRows) : null);
  }

  function buildSelectedSections() {
    const sections = {};
    if (state.exportSkills) sections.skills = hasSkillsData(state.skills) ? state.skills : null;
    if (state.exportMap) sections.map = hasMapData(state.map) ? state.map : null;
    if (state.exportPets) sections.pets = hasPetTeamData(state.pets) ? state.pets : null;
    if (state.exportEquip) sections.equip = hasEquipData(state.equip) ? { trinkets: state.equip.trinkets, gear: sanitizeGear(gearItems, state.equip.gear, classIdOf(state.skills.cls)) } : null;
    if (state.exportNotes) sections.notes = sanitizeNotes(state.notes);
    return sections;
  }

  function openShareModal(triggerEl) {
    state.skills.popupOpen = false;
    removePopup();

    let shareMsg = null;
    let shareOutput = '';
    let importMsg = null;
    let draftImport = '';

    const bodyEl = h('div', { class: 'bp-modal-body' });

    function writeClipboard(txt, okLabel) {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(txt).then(
          () => { shareMsg = { kind: 'ok', text: okLabel }; drawModal(); },
          () => { shareMsg = { kind: 'ok', text: `${okLabel} (copy from box below).` }; drawModal(); },
        );
      } else {
        shareMsg = { kind: 'ok', text: `${okLabel} (copy from box below).` };
        drawModal();
      }
    }

    function drawModal() {
      const sSpent = skillsPointsSpent(state.skills);
      const mSpent = mapPointsSpent(state.map);
      const nBytes = new TextEncoder().encode(state.notes || '').length;
      const anyChecked = state.exportSkills || state.exportMap || state.exportPets || state.exportEquip || state.exportNotes;

      const exportCard = h('div', { class: 'bp-share-card' },
        h('h3', {}, 'Export Build'),
        h('p', { class: 'bp-modal-hint' }, 'Unchecked sections stay unchanged when someone imports your link. Checked empty sections clear them.'),
        h('div', { class: 'bp-checks' },
          h('div', { class: 'bp-check-row' },
            h('label', {},
              h('input', {
                type: 'checkbox',
                checked: state.exportSkills,
                onchange: (e) => { state.exportSkills = e.target.checked; shareMsg = null; drawModal(); },
              }),
              `Skills (${cs.classes[state.skills.cls].name})`),
            h('span', { class: 'bp-status ' + (hasSkillsData(state.skills) ? 'is-ready' : 'is-empty') },
              hasSkillsData(state.skills) ? `${sSpent} pts` : 'Empty')),
          h('div', { class: 'bp-check-row' },
            h('label', {},
              h('input', {
                type: 'checkbox',
                checked: state.exportMap,
                onchange: (e) => { state.exportMap = e.target.checked; shareMsg = null; drawModal(); },
              }),
              'Star Board'),
            h('span', { class: 'bp-status ' + (hasMapData(state.map) ? 'is-ready' : 'is-empty') },
              hasMapData(state.map) ? `${mSpent} pts` : 'Empty')),
          h('div', { class: 'bp-check-row' },
            h('label', {},
              h('input', {
                type: 'checkbox',
                checked: state.exportNotes,
                onchange: (e) => { state.exportNotes = e.target.checked; shareMsg = null; drawModal(); },
              }),
              'Description'),
            h('span', { class: 'bp-status ' + (hasNotesData(state.notes) ? 'is-ready' : 'is-empty') },
              hasNotesData(state.notes) ? `${nBytes} B` : 'Empty')),
          h('div', { class: 'bp-check-row' },
            h('label', {}, h('input', { type: 'checkbox', checked: state.exportPets, onchange: e => { state.exportPets = e.target.checked; shareMsg = null; drawModal(); } }), 'Pets'),
            h('span', { class: 'bp-status ' + (hasPetTeamData(state.pets) ? 'is-ready' : 'is-empty') }, hasPetTeamData(state.pets) ? 'Team configured' : 'Empty')),
          h('div', { class: 'bp-check-row' },
            h('label', {}, h('input', { type: 'checkbox', checked: state.exportEquip, onchange: e => { state.exportEquip = e.target.checked; shareMsg = null; drawModal(); } }), 'Equipment'),
            h('span', { class: 'bp-status ' + (hasEquipData(state.equip) ? 'is-ready' : 'is-empty') }, hasEquipData(state.equip) ? 'Loadout configured' : 'Empty'))),
        h('div', { class: 'bp-actions-row' },
          h('button', {
            type: 'button', class: 'bp-btn is-primary',
            onclick: () => {
              if (!anyChecked) {
                shareMsg = { kind: 'err', text: 'Select at least one section to export.' };
                shareOutput = '';
                drawModal();
                return;
              }
              const baseUrl = `${location.origin}${location.pathname}`;
              const link = encodeV2Link(cs, sm, buildSelectedSections(), baseUrl);
              shareOutput = link;
              markSaved();
              writeClipboard(link, `Compact #b2 link copied (${link.length - baseUrl.length} chars)!`);
            },
          }, 'Copy Link'),
          h('button', {
            type: 'button', class: 'bp-btn',
            onclick: () => {
              if (!anyChecked) {
                shareMsg = { kind: 'err', text: 'Select at least one section to export.' };
                shareOutput = '';
                drawModal();
                return;
              }
              const json = JSON.stringify(buildJsonV2Payload(buildSelectedSections()), null, 2);
              shareOutput = json;
              markSaved();
              writeClipboard(json, 'JSON v2 copied!');
            },
          }, 'Copy JSON'),
          h('button', {
            type: 'button', class: 'bp-btn',
            onclick: () => {
              const lines = [];
              if (state.exportSkills && hasSkillsData(state.skills)) lines.push(encodeSkillsC2(cs, state.skills));
              if (state.exportMap && hasMapData(state.map)) lines.push(encodeMapM2(sm, state.map));
              if (!lines.length) {
                shareMsg = { kind: 'err', text: 'Add points to Skills or Star Board to export IdleArc c2/m2 codes.' };
                shareOutput = '';
                drawModal();
                return;
              }
              const raw = lines.join('\n');
              shareOutput = raw;
              writeClipboard(raw, 'IdleArc code copied!');
            },
          }, 'IdleArc c2/m2')),
        shareMsg ? h('div', { class: 'bp-msg ' + (shareMsg.kind === 'err' ? 'is-err' : 'is-ok') }, shareMsg.text) : null,
        shareOutput ? h('textarea', { class: 'bp-textarea', readonly: true, value: shareOutput }) : null);

      const importInput = h('textarea', {
        class: 'bp-textarea',
        placeholder: 'Paste compact #b2= link, legacy #b= link, JSON v1/v2, or IdleArc c2 / m2 code...',
        value: draftImport,
        oninput: (e) => { draftImport = e.target.value; },
      });

      const importCard = h('div', { class: 'bp-share-card' },
        h('h3', {}, 'Import Build'),
        importInput,
        h('div', { class: 'bp-actions-row' },
          h('button', {
            type: 'button', class: 'bp-btn is-primary',
            onclick: () => {
              const raw = importInput.value.trim();
              draftImport = raw;
              if (!raw) {
                importMsg = { kind: 'err', text: 'Paste a share link, JSON bundle, or c2/m2 code first.' };
                drawModal();
                return;
              }
              try {
                const decoded = decodeShareInput(cs, sm, raw);
                const merged = mergeImportedBuild(cs, sm, state, decoded.sections);
                state.skills = merged.next.skills;
                state.map = merged.next.map;
                state.equip = { ...(merged.next.equip && typeof merged.next.equip === 'object' ? merged.next.equip : {}), trinkets: sanitizeTrinketLoadout(trinketsData, merged.next.equip?.trinkets) };
                state.pets = sanitizePetTeam(petsData, merged.next.pets);
                state.notes = merged.next.notes;

                if (merged.updated.includes('Pets')) state.tab = 'pets';
                else if (merged.updated.includes('Equipment')) state.tab = 'trinkets';
                else if (merged.updated.includes('Skills') && !merged.updated.includes('Star Board')) state.tab = 'skills';
                else if (merged.updated.includes('Star Board') && !merged.updated.includes('Skills')) state.tab = 'map';

                const parts = [];
                if (merged.updated.length) parts.push(`Loaded: ${merged.updated.join(' + ')}`);
                if (merged.cleared.length) parts.push(`Cleared: ${merged.cleared.join(' + ')}`);
                const allWarn = [...decoded.warnings, ...merged.warnings];
                if (allWarn.length) parts.push(allWarn.join(' '));

                importMsg = { kind: 'ok', text: parts.join(' · ') || 'Build updated.' };
                persist();
                render();
                drawModal();
              } catch (err) {
                importMsg = { kind: 'err', text: `Import failed: ${err.message}` };
                drawModal();
              }
            },
          }, 'Import')),
        importMsg ? h('div', { class: 'bp-msg ' + (importMsg.kind === 'err' ? 'is-err' : 'is-ok') }, importMsg.text) : null);

      bodyEl.replaceChildren(exportCard, importCard);
    }

    drawModal();
    openOverlay({
      title: 'Share & Import',
      subtitle: 'Compact #b2 links, JSON v2, legacy #b links & IdleArc c2/m2 codes',
      content: bodyEl,
      triggerEl,
      label: 'Share and import build',
    });
  }

  function render() {
    removePopup();
    persist();
    const shareBtn = h('button', {
      type: 'button',
      class: 'bp-btn bp-mini-share',
      onclick: (e) => openShareModal(e.currentTarget),
    }, 'Share / Import');
    const resetBtn = h('button', { type: 'button', class: 'bp-btn bp-mini-reset', onclick: resetBuild }, 'Reset');
    const miniHead = h('div', { class: 'bp-mini-head' },
      h('div', { class: 'bp-mini-left' },
        h('span', { class: 'bp-mini-title' }, 'Build Planner'),
        h('span', { class: 'bp-mini-sub' }, 'Season 3')),
      h('div', { class: 'bp-mini-actions' }, resetBtn, shareBtn));
    const noticeEl = state.notice
      ? h('div', { class: 'bp-msg is-ok bp-notice' },
          h('span', {}, state.notice),
          h('button', {
            type: 'button',
            class: 'bp-pop-close',
            'aria-label': 'Dismiss notice',
            onclick: () => { state.notice = null; render(); },
          }, '×'))
      : null;
    persist(); // autosave this tab's work on every interaction
    const content = state.tab === 'skills' ? renderSkillsTab() : state.tab === 'map' ? renderMapTab() : state.tab === 'pets' ? renderPetsTab() : renderTrinketsTab();
    root.replaceChildren(h('div', { class: 'bp-root' }, miniHead, renderTabs(), noticeEl, content, renderDescription()));
    if (state.tab === 'skills' && state.skills.popupOpen) {
      requestAnimationFrame(showSkillPopup);
    }
  }

  try {
    if (location.hash && (location.hash.includes('b2=') || location.hash.includes('b='))) {
      const decoded = decodeShareInput(cs, sm, location.hash);
      const merged = mergeImportedBuild(cs, sm, state, decoded.sections);
      state.skills = merged.next.skills;
      state.map = merged.next.map;
      state.equip = { ...(merged.next.equip && typeof merged.next.equip === 'object' ? merged.next.equip : {}), trinkets: sanitizeTrinketLoadout(trinketsData, merged.next.equip?.trinkets) };
      state.pets = sanitizePetTeam(petsData, merged.next.pets);
      state.notes = merged.next.notes;
      if (merged.updated.includes('Pets')) state.tab = 'pets';
      else if (merged.updated.includes('Equipment')) state.tab = 'trinkets';
      else if (merged.updated.includes('Skills') && !merged.updated.includes('Star Board')) state.tab = 'skills';
      else if (merged.updated.includes('Star Board') && !merged.updated.includes('Skills')) state.tab = 'map';
      const parts = [];
      if (merged.updated.length) parts.push(`Loaded shared ${merged.updated.join(' + ')}`);
      if (merged.cleared.length) parts.push(`Cleared ${merged.cleared.join(' + ')}`);
      const allWarn = [...decoded.warnings, ...merged.warnings];
      if (allWarn.length) parts.push(allWarn.join(' '));
      state.notice = parts.join(' · ') || null;
      savedSnapshot = buildSnapshot();
      persist();
    }
  } catch (err) {
    state.notice = `Could not load shared link: ${err.message}`;
  }

  render();
}

const { body } = mountPage({ head: false });
body.replaceChildren(h('div', { class: 'a-note' }, 'Loading Season 3 Class Skills & Star Board data…'));
loadData()
  .then(data => buildApp(body, data))
  .catch(err => body.replaceChildren(h('div', { class: 'a-note warn' }, String(err.message || err))));
