// Season 3 Pet + Trinket Build Planner sections.
// UI consumes the Codex JSON as data; no game values are hardcoded here.

const GAME_ART = new URL("../../assets/game/idlearc/images/", import.meta.url);
// Pet id → in-game portrait file where the names differ.
const PET_ART = { diablo: "diabel", bee: "bee-1", bober: "bober-1", patataj: "patataj-1", tuptus: "tuptus-1", octopusia: "octopussy" };

export function emptyPetTeam(data) {
  return { slots: Array.from({ length: data.basics.teamSize }, () => ({ petId: "", nature: "", instinct: "", mutations: [] })) };
}

export const MUTATION_SLOTS = 5;
/** Every mutation name a slot can hold: the Nature mutations plus every pet's Signature. */
export function mutationOptions(data) {
  const normal = data.natures.flatMap(n => n.rank1Mutations.map(m => ({ name: m.name, label: `${m.name} · ${n.name}` })));
  const sigs = data.pets.map(p => ({ name: p.signature.name, label: `${p.signature.name} · ${p.name} Signature` }));
  const seen = new Set();
  return [...normal, ...sigs].filter(o => !seen.has(o.name) && seen.add(o.name));
}

/** A pet slot is the pet, plus an optional Nature, Instinct and up to 5 mutations. */
export function sanitizePetTeam(data, raw) {
  const empty = emptyPetTeam(data);
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.slots)) return empty;
  const petIds = new Set(data.pets.map(p => p.id));
  const natures = new Set(data.natures.map(n => n.name));
  const mutationNames = new Set(mutationOptions(data).map(o => o.name));
  const instincts = new Set(data.instincts.map(x => x.name));
  return {
    slots: empty.slots.map((base, i) => {
      const slot = raw.slots[i] || {};
      const petId = petIds.has(slot.petId) ? slot.petId : "";
      const nature = natures.has(slot.nature) ? slot.nature : base.nature;
      const rawMutations = Array.isArray(slot.mutations) ? slot.mutations : [];
      const used = new Set();
      const mutations = Array.from({ length: MUTATION_SLOTS }, (_, index) => {
        const name = rawMutations[index];
        if (!mutationNames.has(name) || used.has(name)) return "";
        used.add(name);
        return name;
      });
      return { petId, nature, instinct: instincts.has(slot.instinct) ? slot.instinct : "", mutations };
    })
  };
}

export function emptyTrinketLoadout(data) {
  const defaultQuality = data?.qualityTiers?.[0]?.name || "";
  return { slots: Array.from({ length: data?.wornSlots || 3 }, () => ({ trinketId: "", quality: defaultQuality, sideLines: [] })) };
}

export function sanitizeTrinketLoadout(data, raw) {
  const empty = emptyTrinketLoadout(data);
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.slots)) return empty;
  const ids = new Set(data.families.flatMap(f => f.trinkets.map(t => t.id)));
  const lineNames = new Set(data.sideLinesArcforged.map(x => x.name));
  const maxLines = Object.fromEntries(data.qualityTiers.map(q => [q.name, q.sideLines]));
  return {
    slots: empty.slots.map((base, i) => {
      const slot = raw.slots[i] || {};
      const quality = data.qualityTiers.some(q => q.name === slot.quality) ? slot.quality : empty.slots[0].quality;
      const sideLines = [...new Set((Array.isArray(slot.sideLines) ? slot.sideLines : []).filter(x => lineNames.has(x)))].slice(0, maxLines[quality] || 0);
      return { trinketId: ids.has(slot.trinketId) ? slot.trinketId : "", quality, sideLines };
    })
  };
}

export function petTeamWarnings(data, team) {
  const warnings = [];
  const counts = {};
  for (const slot of team.slots.filter(s => s.petId)) {
    for (const m of slot.mutations.filter(Boolean)) counts[m] = (counts[m] || 0) + 1;
  }
  const instincts = team.slots.filter(s => s.petId && s.instinct).map(s => s.instinct);
  for (const name of new Set(instincts)) {
    if (instincts.filter(x => x === name).length > 1) warnings.push(`${name} is on more than one pet; each Instinct counts once per team.`);
  }
  for (const [name, count] of Object.entries(counts)) {
    if (count > data.basics.mutationCapPerTeam) warnings.push(`${name}: picked ${count} times; the team cap is ${data.basics.mutationCapPerTeam}.`);
  }
  return warnings;
}

export function hasPetTeamData(team) {
  return Boolean(team?.slots?.some(s => s.petId || s.nature || s.instinct || s.mutations?.some(Boolean)));
}

export function hasGearData(gear) {
  return Boolean(gear && typeof gear === "object" && Object.values(gear).some(Boolean));
}

export function hasTrinketData(loadout) {
  return Boolean(loadout?.slots?.some(s => s.trinketId || s.sideLines?.length));
}

export function renderPetTab(h, data, team, onChange) {
  const update = (i, patch) => {
    team.slots[i] = { ...team.slots[i], ...patch };
    onChange(sanitizePetTeam(data, team));
  };
  const warnings = petTeamWarnings(data, team);
  const petOptions = [{ value: "", label: "Choose pet…" }, ...data.pets.map(p => ({ value: p.id, label: `${p.name} · ${p.element}` }))];
  const allMutations = mutationOptions(data);
  const instinctOptions = [{ value: "", label: "No Instinct" }, ...data.instincts.map(x => ({ value: x.name, label: x.name }))];
  const natureOptions = [{ value: "", label: "Any Nature" }, ...data.natures.map(n => ({ value: n.name, label: n.name }))];
  const select = (value, options, onchange, disabled = false) =>
    h("select", { value, disabled, onchange }, ...options.map(o => h("option", { value: o.value, selected: o.value === value }, o.label)));
  const cards = team.slots.map((slot, i) => {
    const pet = data.pets.find(p => p.id === slot.petId);
    const img = pet ? h("img", { class: "bp-pet-art", src: new URL("pets/" + (PET_ART[pet.id] || pet.id) + ".webp", GAME_ART).href, alt: "", loading: "lazy" }) : null;
    return h("section", { class: "bp-extra-card" },
      h("div", { class: "bp-extra-head" },
        h("strong", {}, `Pet ${i + 1}`),
        pet ? h("span", { class: "bp-extra-tag" }, `${pet.element} · Signature: ${pet.signature.name}`) : null),
      h("div", { class: "bp-pet-row" }, img,
        h("div", { class: "bp-extra-grid" },
          h("label", { class: "bp-extra-field" }, "Pet", select(slot.petId, petOptions, e => update(i, { petId: e.target.value }))),
          h("label", { class: "bp-extra-field" }, "Nature (optional)", select(slot.nature, natureOptions, e => update(i, { nature: e.target.value }), !pet)),
          h("label", { class: "bp-extra-field" }, "Instinct (optional)", select(slot.instinct, instinctOptions, e => update(i, { instinct: e.target.value }), !pet)))),
      pet ? h("details", { class: "bp-pet-muts", open: slot.mutations.some(Boolean) },
        h("summary", {}, `Mutations (optional)${slot.mutations.some(Boolean) ? ` · ${slot.mutations.filter(Boolean).length} picked` : ""}`),
        h("div", { class: "bp-mutation-grid" }, ...Array.from({ length: MUTATION_SLOTS }, (_, mi) => {
          const selected = slot.mutations[mi] || "";
          const usedElsewhere = new Set(slot.mutations.filter((name, index) => name && index !== mi));
          return h("label", { class: "bp-extra-field" }, `Mutation ${mi + 1}`,
            h("select", { value: selected, onchange: e => { const next = [...slot.mutations]; next[mi] = e.target.value; update(i, { mutations: next }); } },
              h("option", { value: "" }, "None"),
              ...allMutations.filter(m => !usedElsewhere.has(m.name)).map(m =>
                h("option", { value: m.name, selected: m.name === selected }, m.label))));
        }))) : null);
  });
  return h("div", { class: "bp-extra-root" },
    h("div", { class: "bp-extra-summary" },
      h("strong", {}, "Pet Team"),
      h("span", {}, `${data.basics.teamSize} pets · Nature, Instinct and mutations are optional`)),
    ...cards,
    warnings.length ? h("div", { class: "bp-extra-alert" }, ...warnings.map(w => h("div", {}, w))) : null);
}

function trinketCard(h, data, all, slot, i, update) {
  const qualities = data.qualityTiers;
  const lineOptions = data.sideLinesArcforged;
  {
    const trinket = all.find(t => t.id === slot.trinketId);
    const quality = qualities.find(q => q.name === slot.quality) || qualities[0];
    const options = [{ value: "", label: "Choose trinket…" }, ...all.map(t => ({ value: t.id, label: `${t.name} · ${t.family}` }))];
    const selectedLines = slot.sideLines || [];
    return h("section", { class: "bp-extra-card" },
      h("div", { class: "bp-extra-head" },
        h("strong", {}, `Trinket Slot ${i + 1}`),
        h("span", { class: "bp-extra-tag" }, i === 2 ? `Unlocks at ML ${data.slot3UnlockML}` : "Available")),
      h("label", { class: "bp-extra-field" }, "Trinket",
        h("select", { value: slot.trinketId, onchange: e => update(i, { trinketId: e.target.value }) },
          ...options.map(o => h("option", { value: o.value, selected: o.value === slot.trinketId }, o.label)))),
      h("label", { class: "bp-extra-field" }, "Quality",
        h("select", { value: slot.quality, onchange: e => update(i, { quality: e.target.value, sideLines: [] }) },
          ...qualities.map(q => h("option", { value: q.name, selected: q.name === slot.quality }, `${q.name} · ${q.sideLines} side line${q.sideLines === 1 ? "" : "s"}`)))),
      trinket ? h("div", { class: "bp-extra-detail" },
        h("strong", {}, trinket.name),
        h("span", {}, trinket.effect),
        h("span", {}, `${trinket.worksInBoss ? "Works in Boss" : "Does not work in Boss"} · ${trinket.chosenOnly ? "Chosen-only" : "Not marked chosen-only"}`),
        h("span", {}, trinket.family + " · " + trinket.focus),
        trinket.verifyValue ? h("span", { class: "bp-extra-warning" }, `Verify value: ${trinket.verifyValue}`) : null) : null,
      h("div", { class: "bp-extra-subhead" }, `Arcforged side lines · choose up to ${quality.sideLines}`),
      ...Array.from({ length: quality.sideLines }, (_, n) => h("label", { class: "bp-extra-field" }, `Side line ${n + 1}`,
        h("select", { value: selectedLines[n] || "", onchange: e => {
          const next = [...selectedLines];
          next[n] = e.target.value;
          update(i, { sideLines: next.filter(Boolean) });
        }},
          h("option", { value: "" }, "No line selected"),
          ...lineOptions.map(line => h("option", { value: line.name, selected: line.name === selectedLines[n] }, `${line.name} · +${line.valuePct}% ${line.stat}`))))));
  }
}
function trinketReference(h, data) {
  const qualities = data.qualityTiers, lineOptions = data.sideLinesArcforged;
  return [
    h("details", { class: "bp-extra-detail bp-equip-ref" },
      h("summary", {}, "Codex quality reference"),
      ...qualities.map(q => h("span", {}, `${q.name}: ${q.sideLines} side lines · ${Object.entries(q.rates || {}).map(([k,v]) => `${k} ${v}`).join(" · ")}`))),
    h("details", { class: "bp-extra-detail bp-equip-ref" },
      h("summary", {}, "Arcforged side-line reference"),
      ...lineOptions.map(x => h("span", {}, `${x.name}: +${x.valuePct}% ${x.stat}`)))];
}
/* Gear picks: base item only (name + art), no stats. Item data: data/items-codex-s3.json. */
const GEAR_SLOT_ITEM_SLOT = { weapon: "main_hand", offhand: "off_hand", head: "head", neck: "amulet", chest: "chest", ring: "ring", ring2: "ring", belt: "belt", hands: "hands", feet: "feet", torch: "torch" };
const ROGUE = 4, DRUID = 5;

/** Base items allowed in a board slot for a class id (1 Warrior … 5 Druid). */
export function gearChoices(items, slotId, classId) {
  const want = GEAR_SLOT_ITEM_SLOT[slotId];
  if (!want || !Array.isArray(items)) return [];
  const forClass = it => !it.classes || !classId || it.classes.includes(classId);
  if (slotId === "offhand") {
    if (classId === DRUID) return [];
    if (classId === ROGUE) return items.filter(it => it.slot === "main_hand" && forClass(it));
  }
  return items.filter(it => it.slot === want && forClass(it));
}

/** Keep only picks that exist and fit their slot for this class. Shape: { slotId: itemId }. */
export function sanitizeGear(items, raw, classId) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const slotId of Object.keys(GEAR_SLOT_ITEM_SLOT)) {
    const id = Number(raw[slotId]);
    if (id && gearChoices(items, slotId, classId).some(it => it.id === id)) out[slotId] = id;
  }
  return out;
}

const itemArt = (h, item, cls = "bp-eq-art") => item?.image
  ? h("img", { class: cls, src: new URL("items/" + item.image, GAME_ART).href, alt: "", loading: "lazy" }) : null;

/* Equipment tab: the 11 standard gear slots, 2 talismans and 3 trinkets laid out
 * like the in-game preset screen, using Arcana's own equipment icon pack.
 * Gear and talisman slots are layout only for now; trinket slots open their editor. */
export const EQUIPMENT_LAYOUT = Object.freeze([
  [{ id: "torch", label: "Torch" }, { id: "head", label: "Head", big: true }, { id: "neck", label: "Neck" }],
  [{ id: "weapon", label: "Weapon", big: true }, { id: "chest", label: "Chest", big: true }, { id: "offhand", label: "Off-hand", big: true }],
  [{ id: "ring", label: "Ring" }, { id: "belt", label: "Belt" }, { id: "ring2", label: "Ring", icon: "ring2" }],
  [{ id: "talisman1", label: "Talisman", icon: "charm", talisman: true }, { id: "hands", label: "Hands", big: true }, { id: "feet", label: "Feet", big: true }, { id: "talisman2", label: "Talisman", icon: "charm2", talisman: true }]
]);
let selectedSlot = "trinket-0";
// Codex id → in-game trinket art (tk-*.webp), from trinkets.powers[].icon in the game config.
const TRINKET_ART = { windfall: "windfall", surge: "herald", attuned: "attuned", "second-fang": "secondfang", overguard: "overguard", lifewell: "lifewell", bounty: "bounty", tithe: "tithe", prospector: "prospector", "shadow-hound": "hound", "pristine-eye": "pristine", updraft: "bond", tempered: "heartwall", "stored-force": "riposte", rampage: "lifeblood", unbroken: "laststand" };
const trinketArt = (h, id) => TRINKET_ART[id] ? h("img", { class: "bp-eq-art", src: new URL("trinkets/tk-" + TRINKET_ART[id] + ".webp", GAME_ART).href, alt: "", loading: "lazy" }) : null;
export function renderEquipmentTab(h, icon, data, loadout, onChange, rerender, gear = null) {
  const all = data.families.flatMap(f => f.trinkets.map(t => ({ ...t, family: f.name, focus: f.focus })));
  const update = (i, patch) => {
    loadout.slots[i] = { ...loadout.slots[i], ...patch };
    onChange(sanitizeTrinketLoadout(data, loadout));
  };
  const pick = id => { selectedSlot = selectedSlot === id ? "" : id; rerender(); };
  const items = gear?.items || [];
  const picks = gear ? sanitizeGear(items, gear.picks, gear.classId) : {};
  const pickedItem = id => items.find(it => it.id === picks[id]);
  const slotLabel = slot => slot.id === "offhand" && gear?.classId === ROGUE ? "Off-hand weapon" : slot.label;
  const slotButton = (slot, extra = "") => {
    const item = pickedItem(slot.id);
    return h("button", {
      type: "button", class: "bp-eq-slot" + (slot.big ? " is-big" : "") + (slot.talisman ? " is-talisman" : "") + (item ? " is-filled" : "") + extra + (selectedSlot === slot.id ? " is-selected" : ""),
      "aria-pressed": selectedSlot === slot.id, "aria-label": slotLabel(slot) + " slot", onclick: () => pick(slot.id)
    }, itemArt(h, item) || icon("equipment/equipment-" + (slot.icon || slot.id)), h("span", { class: "bp-eq-label" }, item ? item.name : slotLabel(slot)));
  };
  const trinketSlots = loadout.slots.map((slot, i) => {
    const trinket = all.find(t => t.id === slot.trinketId);
    const id = "trinket-" + i;
    return h("button", { type: "button", class: "bp-eq-trinket" + (trinket ? " is-filled" : "") + (selectedSlot === id ? " is-selected" : ""), "aria-pressed": selectedSlot === id, onclick: () => pick(id) },
      (trinket && trinketArt(h, trinket.id)) || icon(trinket ? "ui/gem" : (i === 2 ? "ui/lock" : "ui/plus")),
      h("span", { class: "bp-eq-label" }, trinket ? trinket.name : i === 2 ? "ML " + data.slot3UnlockML : "Trinket " + (i + 1)));
  });
  let detail = null;
  if (selectedSlot.startsWith("trinket-")) {
    const i = Number(selectedSlot.slice(8));
    if (loadout.slots[i]) detail = trinketCard(h, data, all, loadout.slots[i], i, update);
  } else if (selectedSlot) {
    const slot = EQUIPMENT_LAYOUT.flat().find(s => s.id === selectedSlot);
    const choices = slot && !slot.talisman ? gearChoices(items, slot.id, gear?.classId) : [];
    if (slot && !slot.talisman && gear && items.length) {
      const setPick = id => { const next = { ...picks }; if (id) next[slot.id] = id; else delete next[slot.id]; gear.onChange(next); };
      detail = h("section", { class: "bp-extra-card" },
        h("div", { class: "bp-extra-head" }, h("strong", {}, slotLabel(slot)), pickedItem(slot.id) ? h("span", { class: "bp-extra-tag" }, pickedItem(slot.id).name) : null),
        choices.length
          ? h("div", { class: "bp-gear-grid" },
              h("button", { type: "button", class: "bp-gear-choice" + (!picks[slot.id] ? " is-selected" : ""), onclick: () => setPick(null) },
                icon("equipment/equipment-" + (slot.icon || slot.id)), h("span", {}, "None")),
              ...choices.map(it => h("button", { type: "button", class: "bp-gear-choice" + (picks[slot.id] === it.id ? " is-selected" : ""), "aria-pressed": picks[slot.id] === it.id, onclick: () => setPick(it.id) },
                itemArt(h, it, "bp-gear-art"), h("span", {}, it.name))))
          : h("p", { class: "bp-extra-rules" }, "This class has no item for this slot."));
    } else if (slot) detail = h("section", { class: "bp-extra-card" },
      h("div", { class: "bp-extra-head" }, h("strong", {}, slot.label), h("span", { class: "bp-extra-tag" }, "Coming soon")),
      h("p", { class: "bp-extra-rules" }, slot.talisman ? "Talismans aren't in the game data yet." : "Item list is loading."));
  }
  return h("div", { class: "bp-extra-root" },
    h("div", { class: "bp-extra-summary" },
      h("strong", {}, "Equipment Loadout"),
      h("span", {}, "11 gear · 2 talismans · 3 trinkets")),
    h("section", { class: "bp-eq-board", "aria-label": "Equipment loadout" },
      ...EQUIPMENT_LAYOUT.map((row, r) => h("div", { class: "bp-eq-row bp-eq-row-" + (r + 1) }, ...row.map(slot => slotButton(slot)))),
      h("div", { class: "bp-eq-divider" }, h("span", {}, "Trinkets")),
      h("div", { class: "bp-eq-trinkets" }, ...trinketSlots)),
    detail || h("p", { class: "bp-extra-rules" }, "Tap a slot to edit it."),
    ...trinketReference(h, data));
}
