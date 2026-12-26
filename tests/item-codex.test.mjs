import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { implicitValue, variantFor, searchText, awakenUnmodelled } from '../tools/item-codex/engine.js';

const codex = JSON.parse(fs.readFileSync(new URL('../data/items-codex-s3.json', import.meta.url)));
const item = name => codex.items.find(i => i.name === name);
const v = (name, t, l, a = 0) => Math.round(implicitValue(item(name).implicit.byTier, codex.tiers, t, l, a));

test('codex has every base item with tier data', () => {
  assert.equal(codex.items.length, 40);
  for (const it of codex.items) assert.ok(it.implicit.byTier['1'], it.name);
});

test('implicit values match in-game forge readings', () => {
  // Observed in AetherLens exports (forge previews and equipped items).
  assert.equal(v('Claws', 5, 0), 288);
  assert.equal(v('Claws', 5, 13), 420);
  assert.equal(v('Claws', 5, 23), 521);
  assert.equal(v('Claws', 6, 0), 565);
  assert.equal(v('Rusty Dagger', 5, 23), 407);
  assert.equal(v('Rusty Dagger', 4, 19), 186);
  assert.equal(v('Wooden Shield', 4, 0), 15);
  assert.equal(v('Wooden Shield', 4, 5), 16);
  assert.equal(v('Wooden Shield', 6, 18, 20), 288);
  assert.equal(v('Wooden Shield', 6, 21, 20), 289);
});

test('tier and awakened names resolve and are searchable', () => {
  const shield = item('Wooden Shield');
  assert.equal(variantFor(shield, 6).name, 'Gilded Shield');
  assert.equal(variantFor(shield, 6, 3).name, 'Grand Crest Shield');
  assert.ok(searchText(shield).includes('wooden buckler'));
  assert.equal(awakenUnmodelled('life_on_kill', codex), true);
  assert.equal(awakenUnmodelled('block_chance', codex), false);
});
