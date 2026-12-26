// ============================================================
// Build Planner v2 canonical schema & validation (zero DOM).
// Merge semantics:
//   - Key OMITTED from incoming bundle => keep current section
//   - Key PRESENT & EMPTY (null / {} / []) => clear section
// ============================================================

export const BUILD_SCHEMA_VERSION = 2;
export const CLASS_ORDER = ['warrior', 'archer', 'mage', 'rogue', 'druid'];
export const DEFAULT_CLASS = 'mage';
export const MAX_BONUS = 50;
export const MAX_NOTES_BYTES = 1000; // share format stores up to 1023 bytes

/** Return a clean, empty Class Skills editor state. */
export function emptySkillsState(cs, cls = DEFAULT_CLASS) {
  const validCls = cs?.classes?.[cls] ? cls : (CLASS_ORDER.find(k => cs?.classes?.[k]) || DEFAULT_CLASS);
  return {
    cls: validCls,
    treeIndex: 0,
    bonus: 0,
    ranks: {},
    selectedSkill: null,
    popupOpen: false,
    history: [],
  };
}

/** Return a clean, empty Star Board editor state. */
export function emptyMapState() {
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

/** Return a canonical v2 build bundle structure (local state). */
export function createEmptyBuild(cs, cls = DEFAULT_CLASS) {
  return {
    v: BUILD_SCHEMA_VERSION,
    skills: emptySkillsState(cs, cls),
    map: emptyMapState(),
    equip: null,
    pets: null,
    notes: '',
  };
}

/** Flatten all skills in a class into a deterministic ordered list (30 skills per class). */
export function flatClassSkills(cs, cls) {
  const clsObj = cs?.classes?.[cls];
  if (!clsObj) return [];
  const out = [];
  for (let ti = 0; ti < clsObj.trees.length; ti++) {
    const tree = clsObj.trees[ti];
    for (const sk of tree.skills) {
      out.push({ skill: sk, treeIndex: ti, tree });
    }
  }
  return out;
}

/** Sorted list of Star Board power keys (index 0 = none). */
export function starCardsList(sm) {
  return ['', ...Object.keys(sm?.powers || {}).sort()];
}

export function skillsPointsSpent(ss) {
  if (!ss?.ranks) return 0;
  return Object.values(ss.ranks).reduce((a, b) => a + (Number(b) > 0 ? Math.floor(Number(b)) : 0), 0);
}

export function minLevelForSkills(cs, spent) {
  const n = Math.max(0, Math.floor(Number(spent) || 0));
  if (n <= 1) return 1;
  return 1 + (n - 1) * (cs?.levels_per_point || 3);
}

export function mapPointsSpent(ms) {
  if (!ms?.plan) return 0;
  let total = 0;
  for (const p of Object.values(ms.plan)) {
    total += (p?.stars?.length || 0) + (p?.power ? 1 : 0);
  }
  return total;
}

export function chapterPointsSpent(ms, idx) {
  const p = ms?.plan?.[idx];
  if (!p) return 0;
  return (p.stars?.length || 0) + (p.power ? 1 : 0);
}

export function hasSkillsData(ss) {
  return skillsPointsSpent(ss) > 0 || (ss?.bonus || 0) > 0;
}

export function hasMapData(ms) {
  if (!ms?.plan) return false;
  return Object.values(ms.plan).some(p => p && ((p.stars?.length || 0) > 0 || Boolean(p.power) || (p.beacons?.length || 0) > 0));
}

export function hasNotesData(notes) {
  return typeof notes === 'string' && notes.trim().length > 0;
}

/** Strip UI-only fields before persisting or serializing. */
export function serializeSkills(ss) {
  const ranks = {};
  for (const [id, r] of Object.entries(ss?.ranks || {})) {
    const n = Math.floor(Number(r) || 0);
    if (n > 0) ranks[id] = n;
  }
  return {
    cls: ss.cls,
    bonus: Math.max(0, Math.min(MAX_BONUS, Math.floor(Number(ss.bonus) || 0))),
    treeIndex: Math.max(0, Math.floor(Number(ss.treeIndex) || 0)),
    ranks,
  };
}

/** Strip UI-only fields and empty chapters before persisting or serializing. */
export function serializeMap(ms) {
  const plan = {};
  for (const [k, p] of Object.entries(ms?.plan || {})) {
    const stars = Array.isArray(p?.stars) ? [...new Set(p.stars)].sort((a, b) => a - b) : [];
    const beacons = Array.isArray(p?.beacons) ? [...new Set(p.beacons)].sort((a, b) => a - b) : [];
    const power = typeof p?.power === 'string' ? p.power : '';
    if (stars.length || beacons.length || power) {
      plan[String(k)] = { stars, beacons, power };
    }
  }
  return {
    level: Math.max(1, Math.floor(Number(ms?.level) || 50)),
    pack: ms?.pack ? 1 : 0,
    face: typeof ms?.face === 'string' ? ms.face : 'attack',
    chapter: Math.max(0, Math.floor(Number(ms?.chapter) || 0)),
    selectedCell: Math.max(0, Math.floor(Number(ms?.selectedCell) || 0)),
    plan,
  };
}

/**
 * Validate and sanitize a raw skills object against `cs`.
 * Drops unknown skill IDs (or IDs from another class) and clamps ranks to `skill.max`.
 */
export function sanitizeSkills(cs, raw, warnings = []) {
  if (!raw || typeof raw !== 'object') return emptySkillsState(cs, DEFAULT_CLASS);
  const cls = cs?.classes?.[raw.cls] ? raw.cls : null;
  if (!cls) {
    throw new Error(`Unknown class "${raw.cls}".`);
  }
  const s = emptySkillsState(cs, cls);
  s.bonus = Math.max(0, Math.min(MAX_BONUS, Math.floor(Number(raw.bonus) || 0)));
  const flat = flatClassSkills(cs, cls);
  const byId = new Map(flat.map(x => [x.skill.id, x]));

  let dropped = 0;
  let clamped = 0;
  if (raw.ranks && typeof raw.ranks === 'object') {
    for (const [id, val] of Object.entries(raw.ranks)) {
      const hit = byId.get(id);
      if (!hit) {
        dropped++;
        continue;
      }
      const n = Math.floor(Number(val) || 0);
      if (n <= 0) continue;
      if (n > hit.skill.max) {
        s.ranks[id] = hit.skill.max;
        clamped++;
      } else {
        s.ranks[id] = n;
      }
    }
  }

  if (raw.selectedSkill && byId.has(raw.selectedSkill)) {
    s.selectedSkill = raw.selectedSkill;
    s.treeIndex = byId.get(raw.selectedSkill).treeIndex;
  } else if (Number.isInteger(raw.treeIndex) && raw.treeIndex >= 0 && raw.treeIndex < cs.classes[cls].trees.length) {
    s.treeIndex = raw.treeIndex;
  } else {
    const firstRanked = Object.keys(s.ranks)[0];
    if (firstRanked && byId.has(firstRanked)) {
      s.treeIndex = byId.get(firstRanked).treeIndex;
    }
  }

  if (dropped > 0) warnings.push(`Skipped ${dropped} unknown or wrong-class skill${dropped > 1 ? 's' : ''}.`);
  if (clamped > 0) warnings.push(`Clamped ${clamped} skill rank${clamped > 1 ? 's' : ''} to max.`);
  return s;
}

/**
 * Validate and sanitize a raw Star Board object against `sm`.
 * Clamps chapter, cell, beacon, and power indices cleanly.
 */
export function sanitizeMap(sm, raw, warnings = []) {
  if (!raw || typeof raw !== 'object') return emptyMapState();
  const maxCh = Math.max(0, (sm?.chapters?.length || 1) - 1);
  const maxLevel = sm?.max_level || 2000;
  const maxBeacons = sm?.beacons_per_chapter || 3;
  const ms = emptyMapState();

  ms.level = Math.max(1, Math.min(maxLevel, Math.floor(Number(raw.level) || 50)));
  ms.pack = raw.pack ? 1 : 0;
  ms.face = sm?.faces?.includes(raw.face) ? raw.face : (sm?.faces?.[0] || 'attack');
  ms.chapter = Math.max(0, Math.min(maxCh, Math.floor(Number(raw.chapter) || 0)));

  const activeCh = sm?.chapters?.[ms.chapter];
  const activeMaxCell = activeCh ? Math.max(0, (sm.shapes?.[activeCh.shape]?.cells?.length || 1) - 1) : 0;
  ms.selectedCell = Math.max(0, Math.min(activeMaxCell, Math.floor(Number(raw.selectedCell) || 0)));

  let droppedPowers = 0;
  let clampedCells = 0;

  if (raw.plan && typeof raw.plan === 'object') {
    for (const [cStr, p] of Object.entries(raw.plan)) {
      const c = Math.floor(Number(cStr));
      if (!Number.isFinite(c) || c < 0 || c > maxCh || !p || typeof p !== 'object') continue;
      const ch = sm.chapters[c];
      const cellCount = ch ? (sm.shapes?.[ch.shape]?.cells?.length || 0) : 0;

      const stars = [];
      const seenStars = new Set();
      for (const idx of (Array.isArray(p.stars) ? p.stars : [])) {
        const n = Math.floor(Number(idx));
        if (Number.isFinite(n) && n >= 0 && n < cellCount && !seenStars.has(n)) {
          seenStars.add(n);
          stars.push(n);
        } else {
          clampedCells++;
        }
      }
      stars.sort((a, b) => a - b);

      const beacons = [];
      const seenBeacons = new Set();
      for (const idx of (Array.isArray(p.beacons) ? p.beacons : [])) {
        const n = Math.floor(Number(idx));
        if (Number.isFinite(n) && n >= 0 && n < cellCount && !seenBeacons.has(n) && beacons.length < maxBeacons) {
          seenBeacons.add(n);
          beacons.push(n);
        } else if (Number.isFinite(n) && (n < 0 || n >= cellCount)) {
          clampedCells++;
        }
      }
      beacons.sort((a, b) => a - b);

      let power = '';
      if (typeof p.power === 'string' && p.power.length > 0) {
        if (sm.powers && sm.powers[p.power]) power = p.power;
        else droppedPowers++;
      }

      if (stars.length || beacons.length || power) {
        ms.plan[c] = { stars, beacons, power };
      }
    }
  }

  if (droppedPowers > 0) warnings.push(`Skipped ${droppedPowers} unknown Star Board power${droppedPowers > 1 ? 's' : ''}.`);
  if (clampedCells > 0) warnings.push(`Removed ${clampedCells} out-of-range Star Board cell${clampedCells > 1 ? 's' : ''}.`);
  return ms;
}

/** Normalize plain-text build notes (trimmed to MAX_NOTES_BYTES UTF-8). */
export function sanitizeNotes(raw) {
  if (raw === null || raw === undefined) return '';
  const text = String(raw).replace(/\r\n/g, '\n');
  const enc = new TextEncoder();
  const dec = new TextDecoder('utf-8', { fatal: false });
  const bytes = enc.encode(text);
  if (bytes.length <= MAX_NOTES_BYTES) return text;
  return dec.decode(bytes.slice(0, MAX_NOTES_BYTES));
}

/** Pass-through sanitizer for optional future equip/pets payloads so v2 stays lossless. */
export function sanitizeOptionalSection(raw) {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'object') return null;
  if (Array.isArray(raw)) return raw.length ? raw : null;
  return Object.keys(raw).length ? raw : null;
}

/**
 * Determine whether a section value represents an explicit clear (empty) value.
 */
export function isExplicitlyEmptySection(key, val) {
  if (val === null) return true;
  if (key === 'notes') return typeof val === 'string' && val.length === 0;
  if (key === 'skills') {
    if (typeof val !== 'object') return true;
    const ranks = val.ranks && typeof val.ranks === 'object' ? Object.keys(val.ranks).length : 0;
    return ranks === 0 && !(Number(val.bonus) > 0);
  }
  if (key === 'map') {
    if (typeof val !== 'object') return true;
    const plan = val.plan && typeof val.plan === 'object' ? Object.values(val.plan) : [];
    return !plan.some(p => p && ((p.stars?.length || 0) > 0 || Boolean(p.power) || (p.beacons?.length || 0) > 0));
  }
  if (Array.isArray(val)) return val.length === 0;
  if (typeof val === 'object') return Object.keys(val).length === 0;
  return true;
}

/**
 * Merge a decoded incoming partial build object onto `current`:
 * - Omitted key => leave `current[key]` untouched
 * - Present & empty => clear `current[key]`
 * - Present & non-empty => validate & replace `current[key]`
 */
export function mergeImportedBuild(cs, sm, current, incoming) {
  const next = {
    skills: current.skills,
    map: current.map,
    equip: current.equip ?? null,
    pets: current.pets ?? null,
    notes: current.notes ?? '',
  };
  const updated = [];
  const cleared = [];
  const warnings = [];

  if (Object.prototype.hasOwnProperty.call(incoming, 'skills')) {
    if (incoming.skills === null || isExplicitlyEmptySection('skills', incoming.skills)) {
      next.skills = emptySkillsState(cs, current.skills?.cls || DEFAULT_CLASS);
      cleared.push('Skills');
    } else {
      next.skills = sanitizeSkills(cs, incoming.skills, warnings);
      updated.push('Skills');
    }
  }

  if (Object.prototype.hasOwnProperty.call(incoming, 'map')) {
    if (incoming.map === null || isExplicitlyEmptySection('map', incoming.map)) {
      next.map = emptyMapState();
      cleared.push('Star Board');
    } else {
      next.map = sanitizeMap(sm, incoming.map, warnings);
      updated.push('Star Board');
    }
  }

  if (Object.prototype.hasOwnProperty.call(incoming, 'equip')) {
    const clean = sanitizeOptionalSection(incoming.equip);
    next.equip = clean;
    if (clean) updated.push('Equipment');
    else cleared.push('Equipment');
  }

  if (Object.prototype.hasOwnProperty.call(incoming, 'pets')) {
    const clean = sanitizeOptionalSection(incoming.pets);
    next.pets = clean;
    if (clean) updated.push('Pets');
    else cleared.push('Pets');
  }

  if (Object.prototype.hasOwnProperty.call(incoming, 'notes')) {
    const clean = sanitizeNotes(incoming.notes);
    next.notes = clean;
    if (clean.length > 0) updated.push('Notes');
    else cleared.push('Notes');
  }

  return { next, updated, cleared, warnings };
}
