// Season 3 Pet + Trinket Build Planner sections.
// UI consumes the Codex JSON as data; no game values are hardcoded here.

export function emptyPetTeam(data) {
  return { slots: Array.from({ length: data.basics.teamSize }, () => ({
    petId: "", nature: "", instinct: "", rank: "", mutations: [], signaturePetId: ""
  })) };
}

export function sanitizePetTeam(data, raw) {
  const empty = emptyPetTeam(data);
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.slots)) return empty;
  const petIds = new Set(data.pets.map(p => p.id));
  const natures = new Set(data.natures.map(n => n.name));
  const instincts = new Set(data.instincts.map(x => x.name));
  const mutationNames = new Set(data.natures.flatMap(n => n.rank1Mutations.map(m => m.name)));
  return {
    slots: empty.slots.map((base, i) => {
      const slot = raw.slots[i] || {};
      const petId = petIds.has(slot.petId) ? slot.petId : "";
      const nature = natures.has(slot.nature) ? slot.nature : base.nature;
      const rawMutations = Array.isArray(slot.mutations) ? slot.mutations : [];
      const used = new Set();
      const mutations = Array.from({ length: 4 }, (_, index) => {
        const name = rawMutations[index];
        if (!mutationNames.has(name) || used.has(name)) return "";
        used.add(name);
        return name;
      });
      const rankValue = Number(slot.rank);
      const rank = slot.rank === "" || slot.rank === null || slot.rank === undefined || !Number.isFinite(rankValue) || rankValue < 0 ? "" : Math.floor(rankValue);
      return {
        petId,
        nature,
        instinct: instincts.has(slot.instinct) ? slot.instinct : "",
        rank,
        mutations,
        signaturePetId: petId ? (petIds.has(slot.signaturePetId) ? slot.signaturePetId : petId) : ""
      };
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
  const slots = team.slots;
  const pets = slots.map(s => data.pets.find(p => p.id === s.petId)).filter(Boolean);
  const elements = pets.map(p => p.element);
  const uniqueElements = new Set(elements).size;
  const instincts = slots.filter(s => s.petId).map(s => s.instinct).filter(Boolean);
  const allMutations = data.natures.flatMap(n => n.rank1Mutations.map(m => ({ ...m, nature: n.name })));
  const mutationCounts = {};
  const signatureCounts = {};
  for (const slot of slots) {
    if (!slot.petId) continue;
    for (const mutation of slot.mutations.filter(Boolean)) mutationCounts[mutation] = (mutationCounts[mutation] || 0) + 1;
    const signaturePet = data.pets.find(p => p.id === slot.signaturePetId);
    const signatureName = signaturePet?.signature?.name;
    if (signatureName) {
      signatureCounts[signatureName] = (signatureCounts[signatureName] || 0) + 1;
      const key = `Signature: ${signatureName}`;
      mutationCounts[key] = (mutationCounts[key] || 0) + 1;
    }
  }
  for (const [name, count] of Object.entries(mutationCounts)) {
    if (count > data.basics.mutationCapPerTeam) warnings.push(`${name}: selected ${count} times; team cap is ${data.basics.mutationCapPerTeam}.`);
  }
  for (const [name, count] of Object.entries(signatureCounts)) {
    if (count > 1 && count <= data.basics.mutationCapPerTeam) warnings.push(`Signature ${name} is selected on ${count} pets and uses ${count}/${data.basics.mutationCapPerTeam} team mutation slots.`);
  }
  for (const name of new Set(instincts)) {
    const count = instincts.filter(x => x === name).length;
    if (count > 1) warnings.push(`${name}: selected ${count} times; each Instinct counts once per team.`);
  }
  slots.forEach((s, i) => {
    if (!s.petId || !s.instinct) return;
    const pet = data.pets.find(p => p.id === s.petId);
    const sameElement = elements.filter(e => e === pet.element).length;
    const hasBond = s.mutations.filter(Boolean).some(name => {
      const mutation = allMutations.find(m => m.name === name);
      return mutation?.type === "kin" || mutation?.type === "rainbow";
    });
    const ownSig = s.signaturePetId === s.petId;
    const rankValues = slots.map(x => x.rank).filter(x => x !== "");
    const rank = s.rank;
    let active = null;
    if (s.instinct === "Lone Wolf") active = pets.length === data.basics.teamSize && sameElement === 1;
    if (s.instinct === "One Blood") active = pets.length === data.basics.teamSize && uniqueElements === 1;
    if (s.instinct === "Rainbow Pact") active = pets.length === data.basics.teamSize && uniqueElements === data.basics.teamSize;
    if (s.instinct === "Purebred") active = !hasBond;
    if (s.instinct === "Twin Soul") active = ownSig;
    if (s.instinct === "Specialist") {
      const matchingNormal = s.mutations.filter(Boolean).filter(name => allMutations.find(m => m.name === name)?.nature === s.nature).length;
      active = matchingNormal === 4 ? true : null;
    }
    if (s.instinct === "Elder" || s.instinct === "Runt's Luck") {
      if (rank === "" || rankValues.length !== data.basics.teamSize) active = null;
      else {
        const target = s.instinct === "Elder" ? Math.max(...rankValues) : Math.min(...rankValues);
        active = rank === target && rankValues.filter(x => x === target).length === 1;
      }
    }
    if (active === false) warnings.push(`Slot ${i + 1}: ${s.instinct} condition is not met.`);
    if (active === null && (s.instinct === "Elder" || s.instinct === "Runt's Luck")) warnings.push(`Slot ${i + 1}: enter all ${data.basics.teamSize} team ranks to check ${s.instinct}.`);
    if (active === null && s.instinct === "Specialist") warnings.push(`Slot ${i + 1}: Specialist cannot be fully checked because the Codex data does not classify a Signature by Nature.`);
  });
  return warnings;
}

export function hasPetTeamData(team) {
  return Boolean(team?.slots?.some(s => s.petId || s.instinct || s.rank !== "" || s.mutations?.some(Boolean) || s.signaturePetId));
}

export function hasTrinketData(loadout) {
  return Boolean(loadout?.slots?.some(s => s.trinketId || s.sideLines?.length));
}

export function renderPetTab(h, data, team, onChange) {
  const update = (i, patch) => {
    team.slots[i] = { ...team.slots[i], ...patch };
    team = sanitizePetTeam(data, team);
    onChange(team);
  };
  const warnings = petTeamWarnings(data, team);
  const petOptions = [{ value: "", label: "Choose pet…" }, ...data.pets.map(p => ({ value: p.id, label: `${p.name} · ${p.element}${p.sourceVerified.startsWith("prior_") ? " · unverified" : ""}` }))];
  const allMutations = data.natures.flatMap(n => n.rank1Mutations.map(m => ({ ...m, nature: n.name })));
  const natureOptions = [{ value: "", label: "Choose Nature…" }, ...data.natures.map(n => ({ value: n.name, label: n.name }))];
  const instinctOptions = [{ value: "", label: "No Instinct" }, ...data.instincts.map(x => ({ value: x.name, label: x.name }))];
  const signatureOptions = [{ value: "", label: "Use own Signature" }, ...data.pets.map(p => ({ value: p.id, label: `${p.name}: ${p.signature.name}` }))];
  const cards = team.slots.map((slot, i) => {
    const pet = data.pets.find(p => p.id === slot.petId);
    const teamPets = team.slots.map(s => data.pets.find(p => p.id === s.petId)).filter(Boolean);
    const kinCount = pet ? teamPets.filter(p => p.element === pet.element).length : 0;
    const rainbowCount = new Set(teamPets.map(p => p.element)).size;
    const signaturePet = data.pets.find(p => p.id === (slot.signaturePetId || slot.petId));
    return h("section", { class: "bp-extra-card" },
      h("div", { class: "bp-extra-head" },
        h("strong", {}, `Pet ${i + 1}`),
        pet ? h("span", { class: "bp-extra-tag" }, `${pet.element} · ${pet.name}`) : null),
      h("div", { class: "bp-extra-grid" },
        h("label", { class: "bp-extra-field" }, "Species",
          h("select", { value: slot.petId, onchange: e => update(i, { petId: e.target.value, signaturePetId: e.target.value ? (slot.signaturePetId || e.target.value) : "" }) },
            ...petOptions.map(o => h("option", { value: o.value, selected: o.value === slot.petId }, o.label)))),
        h("label", { class: "bp-extra-field" }, "Nature",
          h("select", { value: slot.nature, onchange: e => update(i, { nature: e.target.value }) },
            ...natureOptions.map(o => h("option", { value: o.value, selected: o.value === slot.nature }, o.label)))),
        h("label", { class: "bp-extra-field" }, "Instinct",
          h("select", { value: slot.instinct, onchange: e => update(i, { instinct: e.target.value }) },
            ...instinctOptions.map(o => h("option", { value: o.value, selected: o.value === slot.instinct }, o.label)))),
        h("label", { class: "bp-extra-field" }, "Pet rank (enter observed rank)",
          h("input", { type: "number", min: 0, step: 1, value: slot.rank, placeholder: "Optional", onchange: e => update(i, { rank: e.target.value === "" ? "" : Math.max(0, Math.floor(Number(e.target.value) || 0)) }) }))),
      h("div", { class: "bp-extra-subhead" }, "Normal mutations · choose up to 4"),
      h("div", { class: "bp-mutation-grid" }, ...Array.from({ length: 4 }, (_, mutationIndex) => {
        const selected = slot.mutations[mutationIndex] || "";
        const usedElsewhere = new Set(slot.mutations.filter((name, index) => name && index !== mutationIndex));
        return h("label", { class: "bp-extra-field" }, `Mutation ${mutationIndex + 1}`,
          h("select", { value: selected, onchange: e => {
            const next = [...slot.mutations];
            next[mutationIndex] = e.target.value;
            update(i, { mutations: next });
          }},
            h("option", { value: "" }, "No mutation"),
            ...allMutations.map(m => h("option", {
              value: m.name,
              selected: selected === m.name,
              disabled: usedElsewhere.has(m.name)
            }, `${m.name} · +${m.valuePct}% · ${m.nature}`))));
      })),
      h("label", { class: "bp-extra-field" }, "Signature (transferable)",
        h("select", { value: slot.signaturePetId || slot.petId, disabled: !pet, onchange: e => update(i, { signaturePetId: e.target.value }) },
          ...signatureOptions.map(o => h("option", { value: o.value, selected: o.value === (slot.signaturePetId || slot.petId) }, o.label)))),
      pet ? h("div", { class: "bp-extra-detail" },
        h("span", {}, `Signature: ${signaturePet?.signature.name || pet.signature.name}`),
        h("span", {}, `${signaturePet?.signature.stat1 || pet.signature.stat1} + ${signaturePet?.signature.stat2 || pet.signature.stat2}`),
        pet.sourceVerified.startsWith("prior_") ? h("span", { class: "bp-extra-warning" }, "Prior-planner carry-over; not confirmed in this Codex capture.") : null) : null);
  });
  return h("div", { class: "bp-extra-root" },
    h("div", { class: "bp-extra-summary" },
      h("strong", {}, "Season 3 Pet Team"),
      h("span", {}, "4 slots · 5 mutation positions per pet · Codex mutation values shown at Rank 1")),
    h("div", { class: "bp-extra-rules" },
      `Mutations from every Nature are selectable. A pet finds mutations matching its Nature twice as often. Team mutation cap: ${data.basics.mutationCapPerTeam} copies per mutation, including Signatures. Kin counts matching elements; Rainbow counts distinct team elements. Specialist requires four of the pet's five mutations to match its Nature. The editor checks the four normal slots; the Codex does not classify Signature Nature, so some cases remain unverified.`),
    ...cards,
    warnings.length ? h("div", { class: "bp-extra-alert" }, ...warnings.map(w => h("div", {}, w))) : h("div", { class: "bp-extra-ok" }, "No team-rule conflicts detected in the selected fields." ));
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
const GAME_ART = new URL("../../assets/game/idlearc/images/", import.meta.url);
// Codex id → in-game trinket art (tk-*.webp), from trinkets.powers[].icon in the game config.
const TRINKET_ART = { windfall: "windfall", surge: "herald", attuned: "attuned", "second-fang": "secondfang", overguard: "overguard", lifewell: "lifewell", bounty: "bounty", tithe: "tithe", prospector: "prospector", "shadow-hound": "hound", "pristine-eye": "pristine", updraft: "bond", tempered: "heartwall", "stored-force": "riposte", rampage: "lifeblood", unbroken: "laststand" };
const trinketArt = (h, id) => TRINKET_ART[id] ? h("img", { class: "bp-eq-art", src: new URL("trinkets/tk-" + TRINKET_ART[id] + ".webp", GAME_ART).href, alt: "", loading: "lazy" }) : null;
export function renderEquipmentTab(h, icon, data, loadout, onChange, rerender) {
  const all = data.families.flatMap(f => f.trinkets.map(t => ({ ...t, family: f.name, focus: f.focus })));
  const update = (i, patch) => {
    loadout.slots[i] = { ...loadout.slots[i], ...patch };
    onChange(sanitizeTrinketLoadout(data, loadout));
  };
  const pick = id => { selectedSlot = selectedSlot === id ? "" : id; rerender(); };
  const slotButton = (slot, extra = "") => h("button", {
    type: "button", class: "bp-eq-slot" + (slot.big ? " is-big" : "") + (slot.talisman ? " is-talisman" : "") + extra + (selectedSlot === slot.id ? " is-selected" : ""),
    "aria-pressed": selectedSlot === slot.id, "aria-label": slot.label + " slot", onclick: () => pick(slot.id)
  }, icon("equipment/equipment-" + (slot.icon || slot.id)), h("span", { class: "bp-eq-label" }, slot.label));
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
    if (slot) detail = h("section", { class: "bp-extra-card" },
      h("div", { class: "bp-extra-head" }, h("strong", {}, slot.label + (slot.talisman ? "" : " slot")), h("span", { class: "bp-extra-tag" }, "Coming soon")),
      h("p", { class: "bp-extra-rules" }, "Item picks for this slot aren't in the planner yet. Trinkets can be set now."));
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
