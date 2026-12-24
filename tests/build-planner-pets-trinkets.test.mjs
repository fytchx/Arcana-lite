import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { emptyPetTeam, sanitizePetTeam, petTeamWarnings, emptyTrinketLoadout, sanitizeTrinketLoadout, hasPetTeamData, hasTrinketData, EQUIPMENT_LAYOUT, renderEquipmentTab } from '../tools/build-planner/pets-trinkets.js';
import { encodeBuildV2Code, decodeBuildV2Code } from '../tools/build-planner/share.js';
import { emptySkillsState } from '../tools/build-planner/schema.js';

const petsData = JSON.parse(await readFile(new URL('../data/pets-codex-s3.json', import.meta.url), 'utf8'));
const trinketsData = JSON.parse(await readFile(new URL('../data/trinkets-codex-s3.json', import.meta.url), 'utf8'));
const cs = JSON.parse(await readFile(new URL('../data/class-skills-s3.json', import.meta.url), 'utf8'));
const sm = JSON.parse(await readFile(new URL('../data/star-map-v18.json', import.meta.url), 'utf8'));

test('Pet team defaults to four empty slots and accepts five mutation positions as 4+Signature', () => {
  const empty = emptyPetTeam(petsData);
  assert.equal(empty.slots.length, 4);
  assert.deepEqual(empty.slots[0].mutations, []);
  const team = sanitizePetTeam(petsData, {
    slots: [{ petId: 'crow', nature: 'Fierce', instinct: 'Twin Soul', rank: 5, mutations: ['Attack Damage', 'Crit Damage'], signaturePetId: 'diablo' }]
  });
  assert.equal(team.slots[0].petId, 'crow');
  assert.equal(team.slots[0].signaturePetId, 'diablo', 'Signatures can be transferred');
  assert.equal(team.slots[0].mutations.filter(Boolean).length, 2);
  assert.equal(team.slots.length, 4);
  assert.equal(hasPetTeamData(team), true);
});

test('Pet Nature affects frequency, not which Codex mutations can be selected', () => {
  const team = sanitizePetTeam(petsData, { slots: [{
    petId: 'crow', nature: 'Fierce', instinct: '', rank: '',
    mutations: ['Pet Damage', 'Crit Chance'], signaturePetId: 'crow'
  }] });
  assert.equal(team.slots[0].mutations[0], 'Pet Damage', 'Feral mutation remains selectable on a Fierce pet');
  assert.equal(team.slots[0].mutations[1], 'Crit Chance', 'Keen mutation remains selectable on a Fierce pet');
});

test('Pet sanitizer rejects unknown species, mutation names, and invalid Instincts', () => {
  const team = sanitizePetTeam(petsData, { slots: [{ petId: 'missing', nature: 'missing', instinct: 'missing', mutations: ['not a mutation'] }] });
  assert.equal(team.slots[0].petId, '');
  assert.equal(team.slots[0].nature, '', 'Invalid Nature should fall back to an unselected value.');
  assert.equal(team.slots[0].instinct, '');
  assert.deepEqual(team.slots[0].mutations.filter(Boolean), []);
});

test('Pet team warnings enforce duplicate Instincts and mutation cap', () => {
  const team = emptyPetTeam(petsData);
  for (let i = 0; i < 3; i++) team.slots[i] = {
    petId: ['crow', 'piglet', 'batella'][i], nature: 'Fierce', instinct: 'Lone Wolf',
    rank: 4, mutations: ['Attack Damage'], signaturePetId: ['crow', 'piglet', 'batella'][i]
  };
  const warnings = petTeamWarnings(petsData, team);
  assert.ok(warnings.some(x => x.includes('team cap')));
  assert.ok(warnings.some(x => x.includes('each Instinct counts once')));
});

test('Transferred duplicate Signatures count toward the two-pet mutation cap', () => {
  const team = emptyPetTeam(petsData);
  for (let i = 0; i < 3; i++) {
    team.slots[i] = {
      petId: ['crow', 'piglet', 'batella'][i], nature: 'Fierce', instinct: '',
      rank: '', mutations: [], signaturePetId: 'crow'
    };
  }
  const signatureName = petsData.pets.find(p => p.id === 'crow').signature.name;
  const warnings = petTeamWarnings(petsData, team);
  assert.ok(warnings.some(x => x.includes(signatureName) && x.includes('team cap')));
});

test('Trinket loadout has three separate slots and validates trinkets, quality, and side-line limits', () => {
  const empty = emptyTrinketLoadout();
  assert.equal(empty.slots.length, 3);
  const loadout = sanitizeTrinketLoadout(trinketsData, { slots: [
    { trinketId: 'windfall', quality: 'Radiant', sideLines: ['Might', 'Fang', 'Fortune', 'Might'] },
    { trinketId: 'missing', quality: 'unknown', sideLines: ['missing'] }
  ] });
  assert.equal(loadout.slots[0].trinketId, 'windfall');
  assert.equal(loadout.slots[0].quality, 'Radiant');
  assert.equal(loadout.slots[0].sideLines.length, 3);
  assert.equal(loadout.slots[1].trinketId, '');
  assert.equal(loadout.slots[1].quality, 'Plain');
  assert.equal(hasTrinketData(loadout), true);
});

test('Pets and Trinkets survive compact #b2 share/import as optional sections', () => {
  const pets = sanitizePetTeam(petsData, { slots: [{ petId: 'dragon', nature: 'Fierce', instinct: 'Twin Soul', rank: 20, mutations: ['Attack Damage'], signaturePetId: 'crow' }] });
  const equip = { trinkets: sanitizeTrinketLoadout(trinketsData, { slots: [{ trinketId: 'windfall', quality: 'Gilded', sideLines: ['Might', 'Fang'] }] }).slots };
  const token = encodeBuildV2Code(cs, sm, { pets, equip });
  const decoded = decodeBuildV2Code(cs, sm, token);
  assert.deepEqual(decoded.sections.pets, pets);
  assert.deepEqual(decoded.sections.equip, equip);
  assert.equal(Object.hasOwn(decoded.sections, 'skills'), false);
  assert.equal(emptySkillsState(cs).cls, 'mage');
});


test('Build Planner browser modules pass Node syntax checks without executing browser code', () => {
  for (const path of [
    '../tools/build-planner/tool.js',
    '../tools/build-planner/pets-trinkets.js',
  ]) {
    execFileSync(process.execPath, ['--check', fileURLToPath(new URL(path, import.meta.url))]);
  }
});

test('Equipment tab shows 11 gear slots, 2 talismans and 3 trinkets on a fresh page', () => {
  const slots = EQUIPMENT_LAYOUT.flat();
  assert.equal(slots.filter(s => !s.talisman).length, 11);
  assert.equal(slots.filter(s => s.talisman).length, 2);
  assert.equal(new Set(slots.map(s => s.id)).size, 13);
  const h = (tag, attrs, ...kids) => ({ tag, attrs: attrs || {}, kids: kids.flat().filter(Boolean) });
  const walk = (n, out = []) => { if (n && typeof n === 'object') { out.push(n); (n.kids || []).forEach(k => walk(k, out)); } return out; };
  const tree = renderEquipmentTab(h, name => ({ tag: 'i', attrs: { name }, kids: [] }), trinketsData, emptyTrinketLoadout(trinketsData), () => {}, () => {});
  const nodes = walk(tree);
  assert.equal(nodes.filter(n => String(n.attrs.class || '').split(' ').includes('bp-eq-slot')).length, 13);
  assert.equal(nodes.filter(n => String(n.attrs.class || '').split(' ').includes('bp-eq-trinket')).length, 3);
  for (const n of nodes.filter(n => n.tag === 'i' && n.attrs.name.startsWith('equipment/'))) {
    assert.ok(execFileSync('ls', [fileURLToPath(new URL('../assets/icons/' + n.attrs.name + '.svg', import.meta.url))]));
  }
});
