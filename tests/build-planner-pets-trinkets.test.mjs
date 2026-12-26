import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { emptyPetTeam, sanitizePetTeam, petTeamWarnings, emptyTrinketLoadout, sanitizeTrinketLoadout, hasPetTeamData, hasTrinketData, EQUIPMENT_LAYOUT, renderEquipmentTab, gearChoices, sanitizeGear } from '../tools/build-planner/pets-trinkets.js';
const itemsData = JSON.parse(await readFile(new URL('../data/items-codex-s3.json', import.meta.url), 'utf8'));
import { encodeBuildV2Code, decodeBuildV2Code } from '../tools/build-planner/share.js';
import { emptySkillsState } from '../tools/build-planner/schema.js';

const petsData = JSON.parse(await readFile(new URL('../data/pets-codex-s3.json', import.meta.url), 'utf8'));
const trinketsData = JSON.parse(await readFile(new URL('../data/trinkets-codex-s3.json', import.meta.url), 'utf8'));
const cs = JSON.parse(await readFile(new URL('../data/class-skills-s3.json', import.meta.url), 'utf8'));
const sm = JSON.parse(await readFile(new URL('../data/star-map-v18.json', import.meta.url), 'utf8'));

test('Pet team is four slots of pet, optional Nature and up to 4 mutations', () => {
  const empty = emptyPetTeam(petsData);
  assert.equal(empty.slots.length, 4);
  assert.deepEqual(empty.slots[0], { petId: '', nature: '', mutations: [] });
  const team = sanitizePetTeam(petsData, {
    slots: [{ petId: 'crow', nature: 'Fierce', instinct: 'Twin Soul', rank: 5, mutations: ['Attack Damage', 'Crit Damage'], signaturePetId: 'diablo' }]
  });
  assert.deepEqual(Object.keys(team.slots[0]).sort(), ['mutations', 'nature', 'petId'], 'Old Instinct/Rank/Signature fields are dropped');
  assert.equal(team.slots[0].petId, 'crow');
  assert.equal(team.slots[0].mutations.filter(Boolean).length, 2);
  assert.equal(hasPetTeamData(team), true);
});

test('Pet Nature affects frequency, not which Codex mutations can be selected', () => {
  const team = sanitizePetTeam(petsData, { slots: [{ petId: 'crow', nature: 'Fierce', mutations: ['Pet Damage', 'Crit Chance'] }] });
  assert.equal(team.slots[0].mutations[0], 'Pet Damage');
  assert.equal(team.slots[0].mutations[1], 'Crit Chance');
});

test('Pet sanitizer rejects unknown species, Natures and mutation names', () => {
  const team = sanitizePetTeam(petsData, { slots: [{ petId: 'missing', nature: 'missing', mutations: ['not a mutation'] }] });
  assert.equal(team.slots[0].petId, '');
  assert.equal(team.slots[0].nature, '');
  assert.deepEqual(team.slots[0].mutations.filter(Boolean), []);
});

test('Pet team warns when a mutation passes the team cap', () => {
  const team = emptyPetTeam(petsData);
  for (let i = 0; i < 3; i++) team.slots[i] = { petId: ['crow', 'piglet', 'batella'][i], nature: '', mutations: ['Attack Damage'] };
  assert.ok(petTeamWarnings(petsData, team).some(x => x.includes('team cap')));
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
  const pets = sanitizePetTeam(petsData, { slots: [{ petId: 'dragon', nature: 'Fierce', mutations: ['Attack Damage'] }] });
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

test('Gear slots offer only base items that fit the slot and class', () => {
  const names = (slot, cls) => gearChoices(itemsData.items, slot, cls).map(i => i.name);
  assert.deepEqual(names('offhand', 1), ['Wooden Shield']);
  assert.deepEqual(names('offhand', 3), ['Old Book']);
  assert.deepEqual(names('offhand', 5), [], 'Druid has no off-hand');
  assert.ok(names('offhand', 4).includes('Claws'), 'Rogue dual wields');
  assert.ok(names('weapon', 1).includes('Greatsword') && !names('weapon', 1).includes('Claws'));
  assert.ok(names('ring2', 3).includes("Scholar's Ring"));
  const shield = itemsData.items.find(i => i.name === 'Wooden Shield').id;
  assert.deepEqual(sanitizeGear(itemsData.items, { offhand: shield, head: 99999 }, 1), { offhand: shield });
  assert.deepEqual(sanitizeGear(itemsData.items, { offhand: shield }, 3), {}, 'A Warrior shield is dropped for a Mage');
});
