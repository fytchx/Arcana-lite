import test from "node:test";
import assert from "node:assert/strict";
import {
  PATHFINDER_ML_MIN, PATHFINDER_ML_MAX, PATHFINDER_ML_BIOMES,
  requiredMlXp, calculatePathfinderMlXp, normalizePathfinderMlXp,
  readPathfinderMlXp, savePathfinderMlXp
} from "../src/ml-xp.js";

test("model is bounded, monotone and preserves sampled values", () => {
  assert.equal(PATHFINDER_ML_MIN, 1);
  assert.equal(PATHFINDER_ML_MAX, 500);
  assert.equal(requiredMlXp(0), null);
  assert.equal(requiredMlXp(501), null);
  let previous = 0;
  for (let ml = 1; ml <= 500; ml++) {
    const xp = requiredMlXp(ml);
    assert.ok(xp > previous, "ML " + ml);
    previous = xp;
  }
  for (const [ml, xp] of [[216,207520],[290,537670],[332,821380],[400,1420000],[482,2300000]]) {
    assert.ok(Math.abs(requiredMlXp(ml) - xp) <= (xp >= 1e6 ? 5000 : 6), "ML " + ml);
  }
});

test("early player reports and explicit outlier remain intact", () => {
  for (const [ml,xp] of Object.entries({2:78,4:140,5:156,6:182,7:208,8:234,9:260,10:400,11:437,12:473,13:510,14:546,15:584,16:626,17:671,18:720,19:771,21:886,22:949,23:1010,24:1080,25:1160,26:1240,27:1310,28:1400,29:1490,30:2250,42:4200})) {
    assert.equal(requiredMlXp(Number(ml)), xp, "ML " + ml);
  }
  assert.equal(requiredMlXp(1),52);
  assert.equal(requiredMlXp(3),104);
  assert.equal(requiredMlXp(184),124490);
});

test("journey sums each level independently and excludes the target level", () => {
  const model = calculatePathfinderMlXp({level:332,target:334});
  assert.deepEqual(model.segments.map(x => x.level), [332,333]);
  assert.equal(model.required, requiredMlXp(332) + requiredMlXp(333));
  assert.ok(model.variants[0].kills >= model.variants[1].kills);
  assert.ok(model.variants[1].kills >= model.variants[2].kills);
});

test("auto route follows standard biome unlocks; fixed mode remains fixed", () => {
  assert.deepEqual(Object.fromEntries(PATHFINDER_ML_BIOMES.map(b => [b.id,b.unlockMl])), {
    verdant:0,scorched:10,murky:30,frozen:45,shadow:65,infernal:90,
    elder:115,glass:150,drowned:185,summit:220,rift:260,crown:300
  });
  const auto = calculatePathfinderMlXp({level:185,target:305,farmMode:"auto"});
  assert.deepEqual(auto.zones.map(z => [z.id,z.start]), [
    ["drowned",185],["summit",220],["rift",260],["crown",300]
  ]);
  const fixed = calculatePathfinderMlXp({level:215,target:310,farmMode:"fixed",biome:"glass"});
  assert.deepEqual(fixed.zones.map(z => z.id), ["glass"]);
});

test("progress reduces only the current level requirement", () => {
  const zero = calculatePathfinderMlXp({level:300,target:320,progress:0});
  const half = calculatePathfinderMlXp({level:300,target:320,progress:50});
  assert.equal(half.firstRequired, Math.ceil(requiredMlXp(300)*0.5));
  assert.equal(half.required, zero.required - requiredMlXp(300) + half.firstRequired);
});

test("saved plans normalize and persist without a backend", () => {
  assert.deepEqual(normalizePathfinderMlXp(), {
    level:300,target:310,progress:0,biome:"crown",farmMode:"auto"
  });
  const map = new Map();
  const store = {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
  const saved = savePathfinderMlXp({level:298,target:335,progress:46,biome:"rift",farmMode:"fixed"},store);
  assert.deepEqual(readPathfinderMlXp(store), saved);
});
