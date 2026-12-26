import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cycleCost, stepCost, growth, startRank, essencePlan, mutationList, mutationValue, instinctValue, rankLabel } from '../tools/pet-planner/engine.js';

const d = JSON.parse(fs.readFileSync(new URL('../data/pet-growth-s3.json', import.meta.url)));
const cfgTable = [[1, 50, 10], [2, 75, 15], [3, 113, 23], [5, 253, 51], [9, 1281, 257], [10, 1922, 385], [11, 1960, 392], [20, 2302, 461]];

test('cycle and step costs match the game config table', () => {
  for (const [R, cycle, step] of cfgTable) {
    assert.equal(cycleCost(d, R), cycle, `C(${R})`);
    assert.equal(stepCost(d, R), step, `step(${R})`);
  }
});

test('rank growth, start rank and labels', () => {
  assert.equal(growth(d, 1), 0);
  assert.equal(growth(d, 10), 9);
  assert.equal(growth(d, 12), 10);
  assert.deepEqual([1, 2, 3, 4, 5, 13, 14].map(startRank), [1, 1, 2, 2, 3, 7, 7]);
  assert.equal(rankLabel(5), 'Legendary');
  assert.equal(rankLabel(7), 'Legendary 2★');
});

test('essence plan sums 5 steps per rank minus steps done', () => {
  const p = essencePlan(d, 3, 2, 5); // Rare 2/5 → Legendary
  assert.equal(p.total, 23 * 3 + 34 * 5);
  assert.equal(p.rebirths, 2);
});

test('mutation values match Codex rank 1 and live values at higher ranks', () => {
  const list = mutationList(d);
  const v = (id, r) => mutationValue(d, list.find(m => m.id === id), r).map(x => Math.round(x.value * 100) / 100);
  assert.deepEqual(v('attack_damage', 1), [5]);
  // Live values (Quality 100): AD r7 35, r11 52.5, r19 72.5; Crit r11 28.75; Kin Fury r23 26.8 per unit;
  // Rainbow Fury r23 21.925 per element; Grzybek Signature r23 57.75 / 69.3.
  assert.deepEqual(v('attack_damage', 7), [35]);
  assert.deepEqual(v('attack_damage', 10), [50]);
  assert.deepEqual(v('attack_damage', 11), [52.5]);
  assert.deepEqual(v('attack_damage', 19), [72.5]);
  assert.deepEqual(v('critical_damage', 11), [28.75]);
  assert.deepEqual(v('kin_fury', 1), [2]);
  assert.deepEqual(v('kin_fury', 23), [26.8]);
  assert.deepEqual(v('rainbow_fury', 23), [21.93]);
  assert.deepEqual(v('sig_dragon', 1), [3.5, 3.5]);
  assert.deepEqual(v('sig_grzybek', 23), [57.75, 69.3]);
  const lw = d.instincts.find(i => i.key === 'lone_wolf');
  assert.equal(instinctValue(d, lw, 5), 8);
  assert.equal(instinctValue(d, lw, 6), 16);
  assert.equal(instinctValue(d, lw, 4), null);
});
