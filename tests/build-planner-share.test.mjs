import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import {
  emptyMapState,
  emptySkillsState,
  flatClassSkills,
  mergeImportedBuild,
  sanitizeSkills,
  starCardsList,
} from '../tools/build-planner/schema.js';
import {
  buildJsonV2Payload,
  decodeBuildV2Code,
  decodeMapM2,
  decodeShareInput,
  decodeSkillsC2,
  encodeArcanaV1Hash,
  encodeArcanaV1Payload,
  encodeBuildV2Code,
  encodeMapM2,
  encodeSkillsC2,
  encodeV2Link,
} from '../tools/build-planner/share.js';

const cs = JSON.parse(await readFile(new URL('../data/class-skills-s3.json', import.meta.url), 'utf8'));
const sm = JSON.parse(await readFile(new URL('../data/star-map-v18.json', import.meta.url), 'utf8'));

function makeSampleSkills(count = 12, cls = 'mage') {
  const s = emptySkillsState(cs, cls);
  s.bonus = 3;
  const flat = flatClassSkills(cs, cls);
  for (let i = 0; i < Math.min(count, flat.length); i++) {
    s.ranks[flat[i].skill.id] = Math.min(flat[i].skill.max, (i % 5) + 1);
  }
  s.selectedSkill = flat[0].skill.id;
  return s;
}

function makeSampleMap(chapterIndices = [0, 1, 2, 3, 4]) {
  const cards = starCardsList(sm).slice(1);
  const ms = emptyMapState();
  ms.level = 320;
  ms.pack = 1;
  ms.face = 'pet';
  ms.chapter = chapterIndices[0] ?? 0;
  ms.selectedCell = 7;
  for (let i = 0; i < chapterIndices.length; i++) {
    const chIdx = chapterIndices[i];
    ms.plan[chIdx] = {
      stars: [0, 2, 5, 8, 12, 19, 25, 33, 41, 48].slice(0, 4 + (i % 7)),
      beacons: i % 2 === 0 ? [3, 18] : [6],
      power: cards[i % cards.length] || '',
    };
  }
  return ms;
}

test('encodeMapM2 fixes skipped-chapter silent data loss', () => {
  const ms = makeSampleMap([0, 4]); // chapters 1, 2, 3 intentionally empty
  const encoded = encodeMapM2(sm, ms);
  const decoded = decodeMapM2(sm, encoded);
  assert.ok(decoded.plan[0], 'Chapter 0 should survive round-trip');
  assert.ok(decoded.plan[4], 'Chapter 4 should survive even when chapters 1–3 are empty');
  assert.deepEqual(decoded.plan[4].stars, ms.plan[4].stars);
  assert.deepEqual(decoded.plan[4].beacons, ms.plan[4].beacons);
  assert.equal(decoded.plan[4].power, ms.plan[4].power);
});

test('decodeSkillsC2 validates class ownership, clamps rank, and warns on revision drift', () => {
  const mageSkill = flatClassSkills(cs, 'mage')[0].skill;
  const warriorSkill = flatClassSkills(cs, 'warrior')[0].skill;
  const warnings = [];
  const raw = `c2~oldrev~50~mage~2~${mageSkill.id}~${mageSkill.id}.99~${warriorSkill.id}.5`;
  const decoded = decodeSkillsC2(cs, raw, warnings);
  assert.equal(decoded.ranks[mageSkill.id], mageSkill.max, 'Should clamp to skill.max');
  assert.equal(decoded.ranks[warriorSkill.id], undefined, 'Should reject cross-class skill ID');
  assert.ok(warnings.some(w => w.includes('revision')), 'Should warn on revision mismatch');
});

test('v2 #b2 round-trips empty, skills-only, map-only, notes-only, partial, and full bundles', () => {
  const skills = makeSampleSkills(22, 'mage');
  const map = makeSampleMap([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const notes = 'Boss opener: ignite → nova (test UTF-8: ✓)';

  // Empty explicit clears
  const emptyCode = encodeBuildV2Code(cs, sm, { skills: null, map: null, notes: '' });
  const emptyDec = decodeBuildV2Code(cs, sm, emptyCode);
  assert.ok(Object.prototype.hasOwnProperty.call(emptyDec.sections, 'skills'));
  assert.equal(Object.keys(emptyDec.sections.skills.ranks).length, 0);
  assert.ok(Object.prototype.hasOwnProperty.call(emptyDec.sections, 'map'));
  assert.equal(Object.keys(emptyDec.sections.map.plan).length, 0);
  assert.equal(emptyDec.sections.notes, '');

  // Skills only (omits map & notes)
  const skOnly = decodeShareInput(cs, sm, encodeV2Link(cs, sm, { skills }, 'https://example.com/'));
  assert.equal(skOnly.format, 'b2');
  assert.equal(Object.prototype.hasOwnProperty.call(skOnly.sections, 'map'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(skOnly.sections, 'notes'), false);
  assert.deepEqual(skOnly.sections.skills.ranks, skills.ranks);
  assert.equal(skOnly.sections.skills.bonus, skills.bonus);

  // Map only
  const mapOnly = decodeShareInput(cs, sm, encodeV2Link(cs, sm, { map }, 'https://example.com/'));
  assert.equal(Object.prototype.hasOwnProperty.call(mapOnly.sections, 'skills'), false);
  assert.equal(mapOnly.sections.map.level, map.level);
  assert.equal(mapOnly.sections.map.face, map.face);
  assert.deepEqual(mapOnly.sections.map.plan[9].stars, map.plan[9].stars);

  // Notes only
  const notesOnly = decodeShareInput(cs, sm, encodeV2Link(cs, sm, { notes }, 'https://example.com/'));
  assert.equal(notesOnly.sections.notes, notes);
  assert.equal(Object.prototype.hasOwnProperty.call(notesOnly.sections, 'skills'), false);

  // Full including optional equip/pets round-trip
  const equip = { weapon: 'infernal-staff' };
  const pets = ['phoenix'];
  const full = decodeShareInput(cs, sm, encodeV2Link(cs, sm, { skills, map, equip, pets, notes }));
  assert.deepEqual(full.sections.skills.ranks, skills.ranks);
  assert.deepEqual(full.sections.map.plan[4], map.plan[4]);
  assert.deepEqual(full.sections.equip, equip);
  assert.deepEqual(full.sections.pets, pets);
  assert.equal(full.sections.notes, notes);
});

test('mergeImportedBuild distinguishes omitted vs explicitly empty sections', () => {
  const current = {
    skills: makeSampleSkills(5, 'mage'),
    map: makeSampleMap([0, 2]),
    equip: { weapon: 'test' },
    pets: ['owl'],
    notes: 'Keep me',
  };

  // Omitted map & notes must stay untouched
  const partialJson = JSON.stringify(buildJsonV2Payload({ skills: null }));
  const decoded = decodeShareInput(cs, sm, partialJson);
  const merged = mergeImportedBuild(cs, sm, current, decoded.sections);
  assert.deepEqual(merged.cleared, ['Skills']);
  assert.equal(Object.keys(merged.next.skills.ranks).length, 0);
  assert.deepEqual(merged.next.map.plan, current.map.plan, 'Omitted map must be preserved');
  assert.equal(merged.next.notes, 'Keep me', 'Omitted notes must be preserved');
  assert.deepEqual(merged.next.equip, current.equip, 'Omitted equip must be preserved');
  assert.deepEqual(merged.next.pets, current.pets, 'Omitted pets must be preserved');
});

test('legacy v1 #b=, raw c2, and raw m2 inputs remain importable', () => {
  const skills = makeSampleSkills(8, 'warrior');
  const map = makeSampleMap([0, 3]);

  // Legacy v1 hash link
  const v1Link = encodeArcanaV1Hash(encodeArcanaV1Payload(cs, sm, { skills, map }));
  const decV1 = decodeShareInput(cs, sm, v1Link);
  assert.equal(decV1.format, 'b1');
  assert.deepEqual(decV1.sections.skills.ranks, skills.ranks);
  assert.deepEqual(decV1.sections.map.plan[3].stars, map.plan[3].stars);

  // Raw c2 + m2 combined lines
  const rawIdle = `${encodeSkillsC2(cs, skills)}\n${encodeMapM2(sm, map)}`;
  const decIdle = decodeShareInput(cs, sm, rawIdle);
  assert.equal(decIdle.format, 'idle');
  assert.deepEqual(decIdle.sections.skills.ranks, skills.ranks);
  assert.deepEqual(decIdle.sections.map.plan[3].stars, map.plan[3].stars);
});

test('v2 #b2 link is >50% shorter than legacy v1 #b link for full build', () => {
  const skills = makeSampleSkills(22, 'mage');
  const map = makeSampleMap([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const v1 = encodeArcanaV1Hash(encodeArcanaV1Payload(cs, sm, { skills, map }));
  const v2 = encodeV2Link(cs, sm, { skills, map });
  const savings = 1 - v2.length / v1.length;
  assert.ok(
    savings > 0.5,
    `Expected >50% savings, got ${(savings * 100).toFixed(1)}% (v1=${v1.length}, v2=${v2.length})`
  );
});

test('rejects malformed inputs and sanitizes invalid skill ranks', () => {
  assert.throws(() => decodeShareInput(cs, sm, ''));
  assert.throws(() => decodeShareInput(cs, sm, 'not-a-build-code'));
  assert.throws(() => decodeBuildV2Code(cs, sm, '!!!bad-b64!!!'));
  assert.throws(
    () => decodeBuildV2Code(cs, sm, 'A'),
    /Incomplete share code.*truncated/,
    'Impossible Base64URL lengths should report a truncated link instead of leaking an atob error.'
  );

  const warnings = [];
  const sk = flatClassSkills(cs, 'druid')[0].skill;
  const clean = sanitizeSkills(cs, { cls: 'druid', ranks: { [sk.id]: 999, fake_id: 3 } }, warnings);
  assert.equal(clean.ranks[sk.id], sk.max);
  assert.equal(clean.ranks.fake_id, undefined);
  assert.equal(warnings.length, 2);
});
