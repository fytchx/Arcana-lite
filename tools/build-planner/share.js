// ============================================================
// Build Planner compact sharing & legacy import/export codec.
// Zero DOM dependencies — runs identically in browser & Node.
//
// Formats supported:
//   - Export & Import: Compact binary v2 (`#b2=<base64url>`)
//   - Export & Import: Canonical JSON v2 (`{ v: 2, ... }`)
//   - Export & Import: IdleArc `c2~...` and `m2~...` codes
//   - Import only:     Legacy Arcana v1 (`#b=<base64url>`) & JSON v1
//
// Semantics:
//   - Omitted section key => leave existing section unchanged on import
//   - Included & empty section => explicitly clear that section on import
// ============================================================

import {
  BitReader,
  BitWriter,
  b64UrlToBytes,
  bytesToB64Url,
  bytesToUtf8,
  utf8ToBytes,
} from '../../core/codec.js';
import {
  BUILD_SCHEMA_VERSION,
  CLASS_ORDER,
  MAX_BONUS,
  MAX_NOTES_BYTES,
  emptyMapState,
  emptySkillsState,
  flatClassSkills,
  isExplicitlyEmptySection,
  minLevelForSkills,
  sanitizeMap,
  sanitizeNotes,
  sanitizeOptionalSection,
  sanitizeSkills,
  serializeMap,
  serializeSkills,
  skillsPointsSpent,
  starCardsList,
} from './schema.js';

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const V2_BINARY_VERSION = 2;

// -------------------- Legacy IdleArc c2 / m2 --------------------

export function encodeSkillsC2(cs, ss) {
  const spent = skillsPointsSpent(ss);
  const lv = minLevelForSkills(cs, spent);
  const pairs = Object.entries(ss.ranks || {})
    .filter(([, r]) => r > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, r]) => `${id}.${r}`);
  const fallbackFocus = cs.classes[ss.cls].trees[ss.treeIndex || 0]?.skills?.[0]?.id || '';
  const focus = ss.selectedSkill || fallbackFocus;
  return ['c2', cs.revision, lv, ss.cls, ss.bonus || 0, focus, ...pairs].join('~');
}

export function decodeSkillsC2(cs, str, warnings = []) {
  const clean = String(str || '').trim().replace(/^.*#/, '').replace(/^.*=/, '');
  const parts = clean.includes('~') ? clean.split('~') : clean.split(/[:|]/);
  if (parts[0] !== 'c2') return null;
  const [, rev, , cls, bonus, skill, ...pairs] = parts;
  if (!cs?.classes?.[cls]) throw new Error(`Unknown class "${cls}".`);
  if (rev && cs.revision && rev !== cs.revision) {
    warnings.push(`Skills code revision (${rev}) differs from current (${cs.revision}); validated against current tree.`);
  }
  const ranks = {};
  for (const p of pairs) {
    const [id, r] = p.split('.');
    const rk = parseInt(r, 10);
    if (id && rk > 0) ranks[id] = rk;
  }
  return sanitizeSkills(cs, {
    cls,
    bonus: Math.max(0, parseInt(bonus, 10) || 0),
    selectedSkill: skill || null,
    ranks,
  }, warnings);
}

export function encodeMapM2(sm, ms) {
  const cards = starCardsList(sm);
  const plan = ms?.plan || {};
  let lastIdx = -1;
  for (let c = 0; c < sm.chapters.length; c++) {
    const p = plan[c];
    if (p && ((p.stars?.length || 0) > 0 || Boolean(p.power) || (p.beacons?.length || 0) > 0)) {
      lastIdx = c;
    }
  }
  const rows = [];
  for (let c = 0; c <= lastIdx; c++) {
    const p = plan[c];
    // Critical fix: keep empty placeholder rows instead of breaking early on skipped chapters.
    if (!p || (!(p.stars?.length || 0) && !p.power && !(p.beacons?.length || 0))) {
      rows.push('');
      continue;
    }
    const mask = [];
    for (const i of (p.stars || [])) {
      const bi = Math.floor(i / 6);
      mask[bi] = (mask[bi] || 0) | (1 << (i % 6));
    }
    const stars = Array.from({ length: mask.length }, (_, i) => B64[mask[i] || 0]).join('');
    const powerIdx = Math.max(0, cards.indexOf(p.power || ''));
    const beacons = [...(p.beacons || [])].sort((a, b) => a - b).map(i => B64[i]).join('');
    rows.push(`${stars}.${B64[powerIdx]}${beacons}`);
  }
  return ['m2', sm.revision, sm.layout, ms.level || 50, ms.pack ? 1 : 0, ms.chapter || 0, ms.selectedCell || 0, ms.face || 'attack', '0', ...rows].join('~');
}

export function decodeMapM2(sm, str, warnings = []) {
  const clean = String(str || '').trim().replace(/^.*#/, '').replace(/^.*=/, '');
  const parts = clean.includes('~') ? clean.split('~') : clean.split(/[:|]/);
  if (parts[0] !== 'm2') return null;
  const [, rev, layout, level, pack, c, cell, face, , ...rows] = parts;
  if (rev && sm.revision && rev !== sm.revision) {
    warnings.push(`Star Board code revision (${rev}) differs from current (${sm.revision}).`);
  }
  if (layout && sm.layout && layout !== sm.layout) {
    warnings.push(`Star Board layout (${layout}) differs from current (${sm.layout}).`);
  }
  const plan = {};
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
    plan[idx] = { stars, beacons, power };
  });

  return sanitizeMap(sm, {
    level: Math.max(1, parseInt(level, 10) || 50),
    pack: pack === '1' ? 1 : 0,
    chapter: parseInt(c, 10) || 0,
    selectedCell: parseInt(cell, 10) || 0,
    face,
    plan,
  }, warnings);
}

// -------------------- Legacy Arcana v1 (#b=) --------------------

export function encodeArcanaV1Payload(cs, sm, sections) {
  const out = { v: 1 };
  if (Object.prototype.hasOwnProperty.call(sections, 'skills')) {
    out.cs = sections.skills ? encodeSkillsC2(cs, sections.skills) : '';
  }
  if (Object.prototype.hasOwnProperty.call(sections, 'map')) {
    out.sm = sections.map ? encodeMapM2(sm, sections.map) : '';
  }
  return out;
}

export function encodeArcanaV1Hash(payload, baseUrl = '') {
  const b64 = bytesToB64Url(utf8ToBytes(JSON.stringify(payload)));
  return `${baseUrl}#b=${b64}`;
}

export function decodeArcanaV1Hash(raw) {
  const m = String(raw || '').match(/#?b=([A-Za-z0-9\-_]+)/);
  if (!m) return null;
  const json = bytesToUtf8(b64UrlToBytes(m[1]));
  return JSON.parse(json);
}

// -------------------- Canonical JSON v2 --------------------

export function buildJsonV2Payload(sections) {
  const out = { v: BUILD_SCHEMA_VERSION };
  if (Object.prototype.hasOwnProperty.call(sections, 'skills')) {
    out.skills = sections.skills === null ? null : serializeSkills(sections.skills);
  }
  if (Object.prototype.hasOwnProperty.call(sections, 'map')) {
    out.map = sections.map === null ? null : serializeMap(sections.map);
  }
  if (Object.prototype.hasOwnProperty.call(sections, 'equip')) {
    out.equip = sanitizeOptionalSection(sections.equip);
  }
  if (Object.prototype.hasOwnProperty.call(sections, 'pets')) {
    out.pets = sanitizeOptionalSection(sections.pets);
  }
  if (Object.prototype.hasOwnProperty.call(sections, 'notes')) {
    out.notes = sanitizeNotes(sections.notes);
  }
  return out;
}

// -------------------- Compact Binary v2 (#b2=) --------------------

function writeSkillsBits(w, cs, ss) {
  const clsIdx = Math.max(0, CLASS_ORDER.indexOf(ss.cls));
  const bonus = Math.max(0, Math.min(MAX_BONUS, Math.floor(Number(ss.bonus) || 0)));
  const flat = flatClassSkills(cs, ss.cls);
  const idxById = new Map(flat.map((x, i) => [x.skill.id, i]));
  const entries = [];
  for (const [id, r] of Object.entries(ss.ranks || {})) {
    const idx = idxById.get(id);
    const rk = Math.floor(Number(r) || 0);
    if (idx !== undefined && rk > 0) {
      entries.push([idx, Math.min(31, rk)]);
    }
  }
  entries.sort((a, b) => a[0] - b[0]);

  w.write(clsIdx, 3);
  w.write(bonus, 6);
  w.write(Math.min(31, entries.length), 5);
  for (const [idx, rk] of entries.slice(0, 31)) {
    w.write(idx, 5);
    w.write(rk, 5);
  }
}

function readSkillsBits(r, cs, warnings) {
  const clsIdx = r.read(3);
  const cls = CLASS_ORDER[clsIdx];
  if (!cls || !cs?.classes?.[cls]) throw new Error('Invalid class index in build code.');
  const bonus = r.read(6);
  const count = r.read(5);
  const flat = flatClassSkills(cs, cls);
  const ranks = {};
  for (let i = 0; i < count; i++) {
    const idx = r.read(5);
    const rk = r.read(5);
    const item = flat[idx];
    if (item && rk > 0) ranks[item.skill.id] = rk;
  }
  return sanitizeSkills(cs, { cls, bonus, ranks }, warnings);
}

function writeMapBits(w, sm, ms) {
  const cards = starCardsList(sm);
  const cardIdxByKey = new Map(cards.map((k, i) => [k, i]));
  const faceIdx = Math.max(0, sm.faces.indexOf(ms.face));
  const maxCh = Math.max(0, sm.chapters.length - 1);
  const level = Math.max(1, Math.min(2047, Math.floor(Number(ms.level) || 50)));
  const chapter = Math.max(0, Math.min(maxCh, Math.floor(Number(ms.chapter) || 0)));
  const selectedCell = Math.max(0, Math.min(63, Math.floor(Number(ms.selectedCell) || 0)));

  const chapters = [];
  for (const [k, p] of Object.entries(ms.plan || {})) {
    const c = Math.floor(Number(k));
    if (!Number.isFinite(c) || c < 0 || c > maxCh || !p) continue;
    const stars = [...new Set(p.stars || [])].filter(n => n >= 0 && n < 61).sort((a, b) => a - b);
    const beacons = [...new Set(p.beacons || [])].filter(n => n >= 0 && n < 61).sort((a, b) => a - b).slice(0, 3);
    const powerIdx = p.power ? (cardIdxByKey.get(p.power) ?? 0) : 0;
    if (stars.length || beacons.length || powerIdx > 0) {
      chapters.push({ c, stars, beacons, powerIdx });
    }
  }
  chapters.sort((a, b) => a.c - b.c);

  w.write(level, 11);
  w.write(ms.pack ? 1 : 0, 1);
  w.write(faceIdx, 2);
  w.write(chapter, 7);
  w.write(selectedCell, 6);
  w.write(Math.min(127, chapters.length), 7);

  for (const ch of chapters.slice(0, 127)) {
    w.write(ch.c, 7);
    w.write(Math.min(63, ch.powerIdx), 6);
    w.write(ch.beacons.length, 2);
    for (const b of ch.beacons) w.write(b, 6);

    // Sparse listing wins whenever <= 9 stars are lit (6 + 6*n <= 61).
    if (ch.stars.length <= 9) {
      w.write(1, 1);
      w.write(ch.stars.length, 6);
      for (const s of ch.stars) w.write(s, 6);
    } else {
      w.write(0, 1);
      const cellCount = sm.shapes?.[sm.chapters[ch.c]?.shape]?.cells?.length || 61;
      const starSet = new Set(ch.stars);
      for (let i = 0; i < cellCount; i++) {
        w.write(starSet.has(i) ? 1 : 0, 1);
      }
    }
  }
}

function readMapBits(r, sm, warnings) {
  const level = r.read(11);
  const pack = r.read(1);
  const faceIdx = r.read(2);
  const chapter = r.read(7);
  const selectedCell = r.read(6);
  const chCount = r.read(7);
  const cards = starCardsList(sm);
  const plan = {};

  for (let i = 0; i < chCount; i++) {
    const c = r.read(7);
    const powerIdx = r.read(6);
    const beaconCount = r.read(2);
    const beacons = [];
    for (let b = 0; b < beaconCount; b++) beacons.push(r.read(6));
    const sparse = r.read(1);
    const stars = [];
    if (sparse) {
      const starCount = r.read(6);
      for (let s = 0; s < starCount; s++) stars.push(r.read(6));
    } else {
      const cellCount = sm.shapes?.[sm.chapters[c]?.shape]?.cells?.length || 61;
      for (let s = 0; s < cellCount; s++) {
        if (r.read(1)) stars.push(s);
      }
    }
    plan[c] = {
      stars,
      beacons,
      power: powerIdx > 0 ? (cards[powerIdx] || '') : '',
    };
  }

  return sanitizeMap(sm, {
    level,
    pack,
    face: sm.faces[faceIdx] || sm.faces[0] || 'attack',
    chapter,
    selectedCell,
    plan,
  }, warnings);
}

function writeJsonSection(w, val) {
  const bytes = utf8ToBytes(JSON.stringify(val));
  if (bytes.length > 4095) throw new Error('Optional section payload exceeds share-link limit.');
  w.write(bytes.length, 12);
  w.writeBytes(bytes);
}

function readJsonSection(r) {
  const len = r.read(12);
  if (len === 0) return null;
  const json = bytesToUtf8(r.readBytes(len));
  return JSON.parse(json);
}

function writeNotesBits(w, notes) {
  const clean = sanitizeNotes(notes);
  const bytes = utf8ToBytes(clean).slice(0, MAX_NOTES_BYTES);
  w.write(bytes.length, 10);
  w.writeBytes(bytes);
}

function readNotesBits(r) {
  const len = r.read(10);
  if (len === 0) return '';
  return sanitizeNotes(bytesToUtf8(r.readBytes(len)));
}

/**
 * Encode any subset of `{ skills, map, equip, pets, notes }` into a compact Base64URL token.
 * Omitting a key leaves it untouched on import; passing an empty/null value clears it on import.
 */
export function encodeBuildV2Code(cs, sm, sections = {}) {
  const incSkills = Object.prototype.hasOwnProperty.call(sections, 'skills');
  const incMap = Object.prototype.hasOwnProperty.call(sections, 'map');
  const incEquip = Object.prototype.hasOwnProperty.call(sections, 'equip');
  const incPets = Object.prototype.hasOwnProperty.call(sections, 'pets');
  const incNotes = Object.prototype.hasOwnProperty.call(sections, 'notes');

  const w = new BitWriter();
  w.write(V2_BINARY_VERSION, 4);
  w.write(incSkills ? 1 : 0, 1);
  w.write(incMap ? 1 : 0, 1);
  w.write(incEquip ? 1 : 0, 1);
  w.write(incPets ? 1 : 0, 1);
  w.write(incNotes ? 1 : 0, 1);
  w.write(0, 3); // reserved

  if (incSkills) {
    const empty = isExplicitlyEmptySection('skills', sections.skills);
    w.write(empty ? 0 : 1, 1);
    if (!empty) writeSkillsBits(w, cs, sections.skills);
  }
  if (incMap) {
    const empty = isExplicitlyEmptySection('map', sections.map);
    w.write(empty ? 0 : 1, 1);
    if (!empty) writeMapBits(w, sm, sections.map);
  }
  if (incEquip) {
    const clean = sanitizeOptionalSection(sections.equip);
    w.write(clean ? 1 : 0, 1);
    if (clean) writeJsonSection(w, clean);
  }
  if (incPets) {
    const clean = sanitizeOptionalSection(sections.pets);
    w.write(clean ? 1 : 0, 1);
    if (clean) writeJsonSection(w, clean);
  }
  if (incNotes) {
    const clean = sanitizeNotes(sections.notes);
    w.write(clean.length > 0 ? 1 : 0, 1);
    if (clean.length > 0) writeNotesBits(w, clean);
  }

  return bytesToB64Url(w.finish());
}

/** Decode a raw `b2` Base64URL token (or `#b2=...` link) into a partial v2 section map. */
export function decodeBuildV2Code(cs, sm, raw) {
  const m = String(raw || '').match(/(?:^|[#?&])b2=([A-Za-z0-9\-_]+)/);
  const token = m ? m[1] : String(raw || '').trim();
  if (!token) throw new Error('Empty v2 build code.');
  const bytes = b64UrlToBytes(token);
  const r = new BitReader(bytes);
  const version = r.read(4);
  if (version !== V2_BINARY_VERSION) {
    throw new Error(`Unsupported build code version (${version}).`);
  }

  const incSkills = r.read(1);
  const incMap = r.read(1);
  const incEquip = r.read(1);
  const incPets = r.read(1);
  const incNotes = r.read(1);
  r.read(3); // reserved

  const out = {};
  const warnings = [];

  if (incSkills) {
    const nonEmpty = r.read(1);
    out.skills = nonEmpty ? readSkillsBits(r, cs, warnings) : emptySkillsState(cs);
  }
  if (incMap) {
    const nonEmpty = r.read(1);
    out.map = nonEmpty ? readMapBits(r, sm, warnings) : emptyMapState();
  }
  if (incEquip) {
    const nonEmpty = r.read(1);
    out.equip = nonEmpty ? sanitizeOptionalSection(readJsonSection(r)) : null;
  }
  if (incPets) {
    const nonEmpty = r.read(1);
    out.pets = nonEmpty ? sanitizeOptionalSection(readJsonSection(r)) : null;
  }
  if (incNotes) {
    const nonEmpty = r.read(1);
    out.notes = nonEmpty ? readNotesBits(r) : '';
  }

  return { format: 'b2', sections: out, warnings };
}

export function encodeV2Link(cs, sm, sections, baseUrl = '') {
  return `${baseUrl}#b2=${encodeBuildV2Code(cs, sm, sections)}`;
}

// -------------------- Universal Share Input Decoder --------------------

/**
 * Decode any supported share format into `{ format, sections, warnings }`:
 *   - `#b2=...` compact binary v2
 *   - `#b=...`  legacy JSON v1
 *   - `{ ... }` JSON v1 (`{ cs, sm }`) or JSON v2 (`{ v: 2, skills, map, ... }`)
 *   - Raw `c2~...` and/or `m2~...` IdleArc strings
 */
export function decodeShareInput(cs, sm, rawInput) {
  const raw = String(rawInput || '').trim();
  if (!raw) throw new Error('Paste a share link, JSON bundle, or c2/m2 code first.');

  // 1. Compact binary v2 link
  if (/(?:^|[#?&])b2=[A-Za-z0-9\-_]+/.test(raw)) {
    return decodeBuildV2Code(cs, sm, raw);
  }

  const warnings = [];
  let bundle = null;
  let format = '';

  // 2. Legacy Arcana v1 hash link
  if (/(?:^|[#?&])b=[A-Za-z0-9\-_]+/.test(raw)) {
    bundle = decodeArcanaV1Hash(raw);
    format = 'b1';
  } else if (raw.startsWith('{')) {
    // 3. Raw JSON bundle (v1 or v2)
    bundle = JSON.parse(raw);
    format = bundle?.v === 2 ? 'json-v2' : 'json-v1';
  }

  if (bundle && typeof bundle === 'object') {
    const sections = {};
    // v2 structured keys (strict omitted-vs-empty preservation)
    if (bundle.v === 2 || Object.prototype.hasOwnProperty.call(bundle, 'skills') || Object.prototype.hasOwnProperty.call(bundle, 'map') || Object.prototype.hasOwnProperty.call(bundle, 'notes') || Object.prototype.hasOwnProperty.call(bundle, 'equip') || Object.prototype.hasOwnProperty.call(bundle, 'pets')) {
      if (Object.prototype.hasOwnProperty.call(bundle, 'skills')) {
        sections.skills = (bundle.skills === null || isExplicitlyEmptySection('skills', bundle.skills))
          ? null
          : sanitizeSkills(cs, bundle.skills, warnings);
      }
      if (Object.prototype.hasOwnProperty.call(bundle, 'map')) {
        sections.map = (bundle.map === null || isExplicitlyEmptySection('map', bundle.map))
          ? null
          : sanitizeMap(sm, bundle.map, warnings);
      }
      if (Object.prototype.hasOwnProperty.call(bundle, 'equip')) {
        sections.equip = sanitizeOptionalSection(bundle.equip);
      }
      if (Object.prototype.hasOwnProperty.call(bundle, 'pets')) {
        sections.pets = sanitizeOptionalSection(bundle.pets);
      }
      if (Object.prototype.hasOwnProperty.call(bundle, 'notes')) {
        sections.notes = bundle.notes === null ? '' : sanitizeNotes(bundle.notes);
      }
      if (Object.keys(sections).length > 0) {
        return { format: format || 'json-v2', sections, warnings };
      }
    }

    // v1 legacy keys (`cs` / `sm`)
    if (Object.prototype.hasOwnProperty.call(bundle, 'cs')) {
      sections.skills = bundle.cs ? (decodeSkillsC2(cs, bundle.cs, warnings) || null) : null;
    }
    if (Object.prototype.hasOwnProperty.call(bundle, 'sm')) {
      sections.map = bundle.sm ? (decodeMapM2(sm, bundle.sm, warnings) || null) : null;
    }
    if (Object.keys(sections).length > 0) {
      return { format: format || 'json-v1', sections, warnings };
    }
    throw new Error('Bundle did not contain any recognized build sections.');
  }

  // 4. Raw IdleArc c2 / m2 lines
  const sections = {};
  const lines = raw.split(/\s+/).filter(Boolean);
  for (const line of lines) {
    if (line.includes('c2~') || line.startsWith('c2')) {
      const ds = decodeSkillsC2(cs, line, warnings);
      if (ds) sections.skills = ds;
    } else if (line.includes('m2~') || line.startsWith('m2')) {
      const dm = decodeMapM2(sm, line, warnings);
      if (dm) sections.map = dm;
    }
  }
  if (!Object.keys(sections).length) {
    throw new Error('Unrecognized build format.');
  }
  return { format: 'idle', sections, warnings };
}
