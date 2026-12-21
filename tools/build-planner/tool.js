// ============================================================
// Arcana Lite — Unified Season 3 Build Planner v2 (In-Game Art)
// Uses official public planner JSONs stored in ../../data/
// Loads official public WebP spell & Star Map icons from idlearc.com
// with graceful fallback if offline/blocked.
// ============================================================
import { mountPage } from '../../core/shell.js';
import { h } from '../../core/ui.js';

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const LOCAL_SKILL_ART = '../../assets/skills/';
const LOCAL_SEASON_ART = '../../assets/season/';
const SKILL_ART_BASE = 'https://idlearc.com/static/images/classes/skills/';
const SEASON_ART_BASE = 'https://idlearc.com/static/images/season/';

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
  const [csRes, smRes] = await Promise.all([
    fetch('../../data/class-skills-s3.json'),
    fetch('../../data/star-map-v18.json'),
  ]);
  if (!csRes.ok || !smRes.ok) throw new Error('Failed to load Season 3 planner data.');
  const [cs, sm] = await Promise.all([csRes.json(), smRes.json()]);
  return { cs, sm };
}

function emptySkillsState(cs, cls = 'mage') {
  const firstId = cs.classes[cls].trees[0].skills[0].id;
  return {
    cls,
    level: 100,
    bonus: 0,
    ranks: {},
    selectedSkill: firstId,
    history: [],
  };
}

function emptyMapState() {
  return {
    level: 50,
    pack: 1,
    face: 'attack',
    chapter: 0,
    selectedCell: 0,
    beaconMode: false,
    plan: {},
  };
}

function getChapterPlan(ms, idx) {
  if (!ms.plan[idx]) {
    ms.plan[idx] = { stars: [], beacons: [], power: '' };
  }
  return ms.plan[idx];
}

function skillsPointsSpent(ss) {
  return Object.values(ss.ranks).reduce((a, b) => a + (b || 0), 0);
}

function skillsPointsBudget(cs, level) {
  return 1 + Math.floor(Math.max(0, level - 1) / cs.levels_per_point);
}

function mapPointsSpent(ms) {
  let total = 0;
  for (const p of Object.values(ms.plan)) {
    total += (p.stars?.length || 0) + (p.power ? 1 : 0);
  }
  return total;
}

function chapterPointsSpent(ms, idx) {
  const p = ms.plan[idx];
  if (!p) return 0;
  return (p.stars?.length || 0) + (p.power ? 1 : 0);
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

function encodeSkillsC2(cs, ss) {
  const pairs = Object.entries(ss.ranks)
    .filter(([, r]) => r > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, r]) => `${id}.${r}`);
  return ['c2', cs.revision, ss.level, ss.cls, ss.bonus, ss.selectedSkill || cs.classes[ss.cls].trees[0].skills[0].id, ...pairs].join('~');
}

function decodeSkillsC2(cs, str) {
  const clean = str.trim().replace(/^.*#/, '').replace(/^.*=/, '');
  const parts = clean.includes('~') ? clean.split('~') : clean.split(/[:|]/);
  if (parts[0] !== 'c2') return null;
  const [, , level, cls, bonus, skill, ...pairs] = parts;
  if (!cs.classes[cls]) throw new Error(`Unknown class "${cls}"`);
  const s = emptySkillsState(cs, cls);
  s.level = Math.max(1, parseInt(level, 10) || 1);
  s.bonus = Math.max(0, parseInt(bonus, 10) || 0);
  s.selectedSkill = skill || s.selectedSkill;
  for (const p of pairs) {
    const [id, r] = p.split('.');
    const rk = parseInt(r, 10);
    if (id && rk > 0) s.ranks[id] = rk;
  }
  return s;
}

function starCardsList(sm) {
  return ['', ...Object.keys(sm.powers).sort()];
}

function encodeMapM2(sm, ms) {
  const cards = starCardsList(sm);
  const rows = [];
  for (let c = 0; c < sm.chapters.length; c++) {
    const p = ms.plan[c];
    if (!p || (!p.stars.length && !p.power && !p.beacons.length)) {
      break;
    }
    const mask = [];
    for (const i of p.stars) {
      const bi = Math.floor(i / 6);
      mask[bi] = (mask[bi] || 0) | (1 << (i % 6));
    }
    const stars = Array.from({ length: mask.length }, (_, i) => B64[mask[i] || 0]).join('');
    const powerIdx = Math.max(0, cards.indexOf(p.power || ''));
    const beacons = [...p.beacons].sort((a, b) => a - b).map(i => B64[i]).join('');
    rows.push(`${stars}.${B64[powerIdx]}${beacons}`);
  }
  return ['m2', sm.revision, sm.layout, ms.level, ms.pack ? 1 : 0, ms.chapter, ms.selectedCell || 0, ms.face, '0', ...rows].join('~');
}

function decodeMapM2(sm, str) {
  const clean = str.trim().replace(/^.*#/, '').replace(/^.*=/, '');
  const parts = clean.includes('~') ? clean.split('~') : clean.split(/[:|]/);
  if (parts[0] !== 'm2') return null;
  const [, , , level, pack, c, cell, face, , ...rows] = parts;
  const ms = emptyMapState();
  ms.level = Math.max(1, parseInt(level, 10) || 50);
  ms.pack = pack === '1' ? 1 : 0;
  ms.chapter = Math.max(0, Math.min(sm.chapters.length - 1, parseInt(c, 10) || 0));
  ms.selectedCell = Math.max(0, parseInt(cell, 10) || 0);
  ms.face = sm.faces.includes(face) ? face : 'attack';
  const cards = starCardsList(sm);
  rows.forEach((row, idx) => {
    if (!row || idx >= sm.chapters.length) return;
    const [maskStr = '', extras = ''] = row.split('.');
    const stars = [];
    for (let bi = 0; bi < maskStr.length; bi++) {
      const val = B64.indexOf(maskStr[bi]);
      if (val < 0) continue;
      for (let bit = 0; bit < 6; bit++) {
        if (val & (1 << bit)) stars.push(bi * 6 + bit);
      }
    }
    const power = extras.length > 0 ? (cards[B64.indexOf(extras[0])] || '') : '';
    const beacons = [];
    for (let i = 1; i < extras.length; i++) {
      const idxCell = B64.indexOf(extras[i]);
      if (idxCell >= 0) beacons.push(idxCell);
    }
    ms.plan[idx] = { stars, beacons, power };
  });
  return ms;
}

function encodeArcanaHash(payload) {
  const json = JSON.stringify(payload);
  const b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${location.origin}${location.pathname}#b=${b64}`;
}

function decodeArcanaHash(raw) {
  const m = raw.match(/#?b=([A-Za-z0-9\-_]+)/);
  if (!m) return null;
  const norm = m[1].replace(/-/g, '+').replace(/_/g, '/');
  const padded = norm + '='.repeat((4 - (norm.length % 4)) % 4);
  const json = decodeURIComponent(escape(atob(padded)));
  return JSON.parse(json);
}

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

function buildApp(root, { cs, sm }) {
  const state = {
    tab: 'skills',
    skills: emptySkillsState(cs, 'mage'),
    map: emptyMapState(),
    exportSkills: true,
    exportMap: true,
    shareOutput: '',
    shareMsg: null,
    importMsg: null,
  };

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
    if (skillsPointsSpent(ss) >= skillsPointsBudget(cs, ss.level)) return 'No points left';
    if (treePointsBelow(ss, tree, skill.tier) < skill.gate) return `Needs ${skill.gate} points below`;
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
      onclick: () => { state.tab = id; render(); },
    }, label, hasData ? h('span', { class: 'bp-tab-dot', title: 'Has data' }) : null);
    return h('div', { class: 'bp-tabs' },
      mk('skills', 'Class Skills', sSpent > 0),
      mk('map', 'Star Map', mSpent > 0),
      mk('share', 'Share / Import', false));
  }

  function renderSkillsTab() {
    const ss = state.skills;
    const budget = skillsPointsBudget(cs, ss.level);
    const spent = skillsPointsSpent(ss);
    const rem = budget - spent;
    const clsObj = cs.classes[ss.cls];

    const clsBtns = h('div', { class: 'bp-classes' },
      ...Object.keys(cs.classes).map(k => h('button', {
        type: 'button',
        class: 'bp-btn' + (ss.cls === k ? ' is-active' : ''),
        onclick: () => {
          state.skills = {
            ...emptySkillsState(cs, k),
            level: ss.level,
            bonus: ss.bonus,
          };
          render();
        },
      }, cs.classes[k].name)));

    const bar = h('div', { class: 'bp-bar' },
      h('label', { class: 'bp-field' }, 'Lv',
        h('input', {
          type: 'number', min: 1, max: cs.max_level || 9999, value: ss.level,
          onchange: (e) => {
            ss.level = Math.max(1, parseInt(e.target.value, 10) || 1);
            state.map.level = ss.level;
            render();
          },
        })),
      h('label', { class: 'bp-field' }, '+All Skills',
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
        type: 'button', class: 'bp-btn', disabled: spent === 0,
        onclick: () => { ss.history.push({ ...ss.ranks }); ss.ranks = {}; render(); },
      }, 'Reset'),
      h('span', { class: 'bp-pill-stat' }, `${rem} left · ${spent}/${budget}`));

    const treesEl = h('div', { class: 'bp-trees' },
      ...clsObj.trees.map((tree) => {
        const treeTotal = tree.skills.reduce((a, s) => a + (ss.ranks[s.id] || 0), 0);
        const tiers = [1, 2, 3, 4].map(tNum => {
          const tSkills = tree.skills.filter(s => s.tier === tNum);
          const gate = tSkills[0]?.gate ?? 0;
          const below = treePointsBelow(ss, tree, tNum);
          const met = below >= gate;
          return h('div', { class: 'bp-tier' },
            h('div', { class: 'bp-tier-label' + (met ? ' is-met' : '') },
              h('span', {}, tNum === 4 ? '20 Points · Ultimate' : `Tier ${tNum}${gate ? ` · ${gate} Points` : ' · Any of 3'}`),
              h('span', {}, gate ? `${below}/${gate}` : 'Open')),
            h('div', { class: 'bp-skills-row' },
              ...tSkills.map(sk => {
                const r = ss.ranks[sk.id] || 0;
                const effBonus = (r > 0 && !sk.ultimate && ss.bonus > 0) ? ss.bonus : 0;
                const lockReason = r === 0 ? canAddSkillPoint(ss, sk, tree) : null;
                return h('button', {
                  type: 'button',
                  class: 'bp-skill'
                    + (r > 0 ? ' is-learned' : '')
                    + (sk.ultimate ? ' is-ult' : '')
                    + (ss.selectedSkill === sk.id ? ' is-selected' : '')
                    + (lockReason ? ' is-locked' : ''),
                  onclick: () => {
                    if (ss.selectedSkill === sk.id && !lockReason) tryAddSkill(sk, tree, 1);
                    else { ss.selectedSkill = sk.id; render(); }
                  },
                },
                  h('div', { class: 'bp-skill-ic-wrap' },
                    skillImg(sk, 'bp-skill-ic'),
                    effBonus ? h('span', { class: 'bp-bonus-pill' }, `+${effBonus}`) : null),
                  h('span', { class: 'bp-rank-pill' }, `${r}/${sk.max}`),
                  h('span', { class: 'bp-skill-name' }, sk.name),
                  sk.ultimate ? h('span', { class: 'bp-ult-tag' }, 'ULT') : null);
              })));
        });
        return h('div', { class: 'bp-tree' },
          h('div', { class: 'bp-tree-head' },
            h('span', {}, tree.name),
            h('span', { class: 'bp-tree-pts' }, `${treeTotal}`)),
          ...tiers);
      }));

    const found = findSkillById(ss, ss.selectedSkill) || findSkillById(ss, clsObj.trees[0].skills[0].id);
    let inspectorEl = null;
    if (found) {
      const { skill: sk, tree } = found;
      const r = ss.ranks[sk.id] || 0;
      const effBonus = (r > 0 && !sk.ultimate && ss.bonus > 0) ? ss.bonus : 0;
      const effRank = r + effBonus;
      const addErr = canAddSkillPoint(ss, sk, tree);
      inspectorEl = h('div', { class: 'bp-inspector' },
        h('div', { class: 'bp-inspector-head' },
          h('div', { class: 'bp-inspector-title' },
            skillImg(sk, 'bp-inspector-ic'),
            h('div', {},
              h('div', {}, h('strong', {}, sk.name)),
              h('small', { style: 'color:#c4b5fd' }, `${tree.name} · ${sk.ultimate ? 'Ultimate' : `Tier ${sk.tier}`} · Rank ${r}/${sk.max}`),
              effBonus ? h('div', { class: 'bp-bonus-note' }, `+${effBonus} bonus ranks · counts as ${effRank}`) : null)),
          h('div', { class: 'bp-inspector-actions' },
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
            }, 'Max'))),
        h('div', { class: 'bp-effect-line' },
          h('span', { class: 'bp-effect-label' }, r > 0 ? `Rank ${effRank}` : 'Each rank'),
          formatSkillLine(sk, effRank || 1)),
        addErr && r < sk.max ? h('small', { style: 'color:#fde68a' }, addErr) : null,
        spent > 0 ? h('small', { style: 'color:#a9a2be' },
          `Respec cost in-game: ${spent} Rubies (ML 1–49) · ${spent * 2} (ML 50–99) · ${spent * 3} (ML 100+)`) : null);
    }

    return h('div', { class: 'bp-root' }, clsBtns, bar, inspectorEl, treesEl);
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
          onchange: (e) => {
            ms.level = Math.max(1, parseInt(e.target.value, 10) || 1);
            state.skills.level = ms.level;
            render();
          },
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
      }, ms.beaconMode ? 'Beacon Mode ON' : `Beacons ${p.beacons.length}/3`),
      h('span', { class: 'bp-pill-stat' }, `${rem} left · ${totalSpent}/${ms.level}`));

    const padX = 30;
    const padY = 28;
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

    // Clip path defs for circular node icons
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
        line.setAttribute('x1', a.x);
        line.setAttribute('y1', a.y);
        line.setAttribute('x2', b.x);
        line.setAttribute('y2', b.y);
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
          if (isBeacon) {
            p.beacons = p.beacons.filter(x => x !== i);
          } else {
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
        img.setAttribute('x', x - ir / 2);
        img.setAttribute('y', y - ir / 2);
        img.setAttribute('width', ir);
        img.setAttribute('height', ir);
        img.setAttribute('opacity', isLit || isBeacon ? '1' : '0.62');
        img.setAttribute('clip-path', 'url(#bp-node-clip)');
        img.setAttributeNS(xlinkNS, 'xlink:href', `${SEASON_ART_BASE}${imgSlug}.webp`);
        img.setAttribute('href', `${SEASON_ART_BASE}${imgSlug}.webp`);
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
        h('div', {},
          h('strong', {}, pow.name),
          h('small', {}, formatPowerEffect(pow.effects))));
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
              beaconSet.has(selIdx)
                ? 'Doubles every lit star touching it'
                : `+${selVal * (selDoubled ? 2 : 1)}${FLAT_STATS.has(selKey) ? '' : '%'}${selDoubled ? ' (doubled by Beacon)' : ''}`))),
        h('div', { class: 'bp-inspector-actions' },
          h('button', {
            type: 'button', class: 'bp-btn', disabled: chSpent === 0 && !p.beacons.length,
            onclick: () => { ms.plan[chIdx] = { stars: [], beacons: [], power: '' }; render(); },
          }, 'Clear Ch'))),
      h('small', { style: 'color:#a9a2be' },
        `Chapter ${chIdx + 1} (${ch.kind}) · ${chSpent}/25 pts · Tap any star to toggle. Enable Beacon Mode to place up to 3 non-touching Beacons.`),
      h('div', { class: 'bp-deck' }, ...deckButtons));

    const { totals, powerTotals } = computeStarTotals();
    const totalRows = [
      ...Object.entries(totals).map(([k, v]) => h('div', { class: 'bp-total-row' },
        h('span', { class: 'bp-total-label' },
          sm.art?.[k] ? seasonImg(sm.art[k], 'bp-total-ic') : null,
          formatStatName(sm, k)),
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

  function validateExport() {
    const sHas = skillsPointsSpent(state.skills) > 0;
    const mHas = mapPointsSpent(state.map) > 0;
    if (!state.exportSkills && !state.exportMap) {
      return 'Check at least one planner (Class Skills or Star Map) to export.';
    }
    const missing = [];
    if (state.exportSkills && !sHas) missing.push('Class Skills');
    if (state.exportMap && !mHas) missing.push('Star Map');
    if (missing.length) {
      const names = missing.join(' and ');
      return `${names} ${missing.length > 1 ? 'have' : 'has'} no data entered yet. Go back and add at least 1 point, or uncheck ${missing.length > 1 ? 'them' : 'it'} above to continue.`;
    }
    return null;
  }

  function copyText(txt, okLabel) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(txt).then(
        () => { state.shareMsg = { kind: 'ok', text: okLabel }; render(); },
        () => { state.shareMsg = { kind: 'ok', text: `${okLabel} (copy from the box below).` }; render(); },
      );
    } else {
      state.shareMsg = { kind: 'ok', text: `${okLabel} (copy from the box below).` };
      render();
    }
  }

  function buildExportPayload() {
    const out = { v: 1 };
    if (state.exportSkills) out.cs = encodeSkillsC2(cs, state.skills);
    if (state.exportMap) out.sm = encodeMapM2(sm, state.map);
    return out;
  }

  function renderShareTab() {
    const sSpent = skillsPointsSpent(state.skills);
    const mSpent = mapPointsSpent(state.map);

    const exportCard = h('div', { class: 'bp-share-card' },
      h('h3', {}, 'Export & Share Build'),
      h('div', { class: 'bp-checks' },
        h('div', { class: 'bp-check-row' },
          h('label', {},
            h('input', {
              type: 'checkbox', checked: state.exportSkills,
              onchange: (e) => { state.exportSkills = e.target.checked; state.shareMsg = null; render(); },
            }),
            `Class Skills (${cs.classes[state.skills.cls].name})`),
          h('span', { class: 'bp-status ' + (sSpent > 0 ? 'is-ready' : 'is-empty') },
            sSpent > 0 ? `${sSpent} pts` : 'Empty')),
        h('div', { class: 'bp-check-row' },
          h('label', {},
            h('input', {
              type: 'checkbox', checked: state.exportMap,
              onchange: (e) => { state.exportMap = e.target.checked; state.shareMsg = null; render(); },
            }),
            'Star Map (v18)'),
          h('span', { class: 'bp-status ' + (mSpent > 0 ? 'is-ready' : 'is-empty') },
            mSpent > 0 ? `${mSpent} pts` : 'Empty'))),
      h('div', { class: 'bp-actions-row' },
        h('button', {
          type: 'button', class: 'bp-btn is-primary',
          onclick: () => {
            const err = validateExport();
            if (err) { state.shareMsg = { kind: 'err', text: err }; state.shareOutput = ''; render(); return; }
            const link = encodeArcanaHash(buildExportPayload());
            state.shareOutput = link;
            copyText(link, 'Arcana share link copied!');
          },
        }, 'Copy Share Link'),
        h('button', {
          type: 'button', class: 'bp-btn',
          onclick: () => {
            const err = validateExport();
            if (err) { state.shareMsg = { kind: 'err', text: err }; state.shareOutput = ''; render(); return; }
            const json = JSON.stringify(buildExportPayload(), null, 2);
            state.shareOutput = json;
            copyText(json, 'JSON bundle copied!');
          },
        }, 'Copy JSON'),
        h('button', {
          type: 'button', class: 'bp-btn',
          onclick: () => {
            const err = validateExport();
            if (err) { state.shareMsg = { kind: 'err', text: err }; state.shareOutput = ''; render(); return; }
            const lines = [];
            if (state.exportSkills) lines.push(encodeSkillsC2(cs, state.skills));
            if (state.exportMap) lines.push(encodeMapM2(sm, state.map));
            const raw = lines.join('\n');
            state.shareOutput = raw;
            copyText(raw, 'IdleArc-compatible code copied!');
          },
        }, 'Copy IdleArc Code')),
      state.shareMsg ? h('div', { class: 'bp-msg ' + (state.shareMsg.kind === 'err' ? 'is-err' : 'is-ok') }, state.shareMsg.text) : null,
      state.shareOutput ? h('textarea', { class: 'bp-textarea', readonly: true, value: state.shareOutput }) : null);

    const importInput = h('textarea', {
      class: 'bp-textarea',
      placeholder: 'Paste an Arcana share link (#b=...), JSON bundle, or IdleArc c2 / m2 build code...',
    });

    const importCard = h('div', { class: 'bp-share-card' },
      h('h3', {}, 'Import Build'),
      importInput,
      h('div', { class: 'bp-actions-row' },
        h('button', {
          type: 'button', class: 'bp-btn is-primary',
          onclick: () => {
            const raw = importInput.value.trim();
            if (!raw) { state.importMsg = { kind: 'err', text: 'Paste a share link, JSON bundle, or c2/m2 code first.' }; render(); return; }
            try {
              const loaded = [];
              const bundle = decodeArcanaHash(raw) || (raw.startsWith('{') ? JSON.parse(raw) : null);
              if (bundle && (bundle.cs || bundle.sm)) {
                if (bundle.cs) { state.skills = decodeSkillsC2(cs, bundle.cs); loaded.push('Class Skills'); }
                if (bundle.sm) { state.map = decodeMapM2(sm, bundle.sm); loaded.push('Star Map'); }
              } else {
                const lines = raw.split(/\s+/).filter(Boolean);
                for (const line of lines) {
                  if (line.includes('c2~') || line.startsWith('c2')) {
                    const ds = decodeSkillsC2(cs, line);
                    if (ds) { state.skills = ds; loaded.push('Class Skills'); }
                  } else if (line.includes('m2~') || line.startsWith('m2')) {
                    const dm = decodeMapM2(sm, line);
                    if (dm) { state.map = dm; loaded.push('Star Map'); }
                  }
                }
              }
              if (!loaded.length) throw new Error('Unrecognized build format.');
              state.importMsg = { kind: 'ok', text: `Loaded: ${loaded.join(' + ')}. Switch tabs to inspect or edit.` };
            } catch (err) {
              state.importMsg = { kind: 'err', text: `Import failed: ${err.message}` };
            }
            render();
          },
        }, 'Import Build')),
      state.importMsg ? h('div', { class: 'bp-msg ' + (state.importMsg.kind === 'err' ? 'is-err' : 'is-ok') }, state.importMsg.text) : null);

    return h('div', { class: 'bp-root' }, exportCard, importCard);
  }

  function render() {
    const content = state.tab === 'skills'
      ? renderSkillsTab()
      : (state.tab === 'map' ? renderMapTab() : renderShareTab());
    root.replaceChildren(h('div', { class: 'bp-root' }, renderTabs(), content));
  }

  try {
    if (location.hash && location.hash.includes('b=')) {
      const bundle = decodeArcanaHash(location.hash);
      if (bundle?.cs) state.skills = decodeSkillsC2(cs, bundle.cs) || state.skills;
      if (bundle?.sm) state.map = decodeMapM2(sm, bundle.sm) || state.map;
      if (bundle?.cs && !bundle?.sm) state.tab = 'skills';
      else if (bundle?.sm && !bundle?.cs) state.tab = 'map';
    }
  } catch (_) {
    // Ignore invalid hash on startup
  }

  render();
}

const { body } = mountPage();
body.replaceChildren(h('div', { class: 'a-note' }, 'Loading Season 3 Class Skills & Star Map data…'));
loadData()
  .then(data => buildApp(body, data))
  .catch(err => body.replaceChildren(h('div', { class: 'a-note warn' }, String(err.message || err))));
