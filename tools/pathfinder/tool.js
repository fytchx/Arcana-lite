import { mountPage } from "../../core/shell.js";
import { h } from "../../core/ui.js";
import { loadPathfinderData } from "./data.js";
import {
  aggregateMaterialCosts, calculateUpgrade, getAwakeningMaxLevel, getAwakeningRankOptions,
  getPathfinderSteps, getProgressionStages, getTierMaxRank, getTierOptions, groupMaterialCosts, pityStepModel
} from "./engine.js";

const { body } = mountPage();
const params = new URLSearchParams(location.search);
let activeTab = params.get("tab") === "calculator" ? "calculator" : "pathfinder";
let data = null;
const pathfinder = { tier: 1, rank: 1, awakened: false, awakeningRank: 1 };
// Fresh page: an item at Awakened A1 +0, aiming for A2 +0.
const calculator = {
  start: { awakened: true, tier: 6, awakeningRank: 1, rank: 0 },
  target: { awakened: true, tier: 6, awakeningRank: 2, rank: 0 },
  quantity: 1, mode: "expected"
};
const number = value => Math.round(Number(value) || 0).toLocaleString("en-US");
const percent = value => value === null ? "Chance unavailable" : (Math.round(value * 10) / 10).toLocaleString("en-US") + "% success";

function selectField(label, value, options, onChange, disabled = false) {
  return h("label", { class: "up-field" },
    h("span", {}, label),
    h("select", { class: "up-select", value: String(value), disabled, onchange: event => onChange(Number(event.target.value)) },
      ...options.map(option => h("option", { value: String(option.value), selected: String(option.value) === String(value), disabled: Boolean(option.disabled) }, option.label)))
  );
}
function rankOptions(max, minimum = 0) {
  return Array.from({ length: max + 1 }, (_, value) => ({ value, label: "+" + value, disabled: value < minimum }));
}
function tabBar() {
  return h("nav", { class: "up-tabs", "aria-label": "Upgrade tools" },
    h("button", { type: "button", class: "up-tab" + (activeTab === "pathfinder" ? " is-active" : ""), "aria-pressed": activeTab === "pathfinder", onclick: () => setTab("pathfinder") }, "Pathfinder"),
    h("button", { type: "button", class: "up-tab" + (activeTab === "calculator" ? " is-active" : ""), "aria-pressed": activeTab === "calculator", onclick: () => setTab("calculator") }, "Item Upgrade Calculator")
  );
}
function setTab(tab) {
  activeTab = tab;
  history.replaceState(null, "", location.pathname + "?tab=" + tab + location.hash);
  render();
}
function pityText(failChance) {
  const odds = pityStepModel(failChance);
  if (!odds) return "Pity unavailable";
  return odds.pityCap === 1 ? "Always succeeds" : "Guaranteed by attempt " + odds.pityCap;
}
function goldLine(gold) {
  return h("div", { class: "up-gold" },
    h("div", { class: "up-gold-row" }, h("span", {}, "Gold"), h("strong", {}, number(gold.total))),
    gold.missingSteps ? h("p", { class: "up-gold-note" }, "Not counted: gold for " + gold.missingSteps + " Awakening Rank-Up step" + (gold.missingSteps === 1 ? "" : "s") + " (price not known yet).") : null,
    h("p", { class: "up-gold-note" }, "Each attempt pays full gold; a gold refund on failure is not confirmed.")
  );
}
function stepCard(step) {
  return h("section", { class: "up-step-card" },
    h("div", { class: "up-step-head" }, h("strong", {}, step.label), h("span", { class: "up-chance" }, percent(step.successChance))),
    h("div", { class: "up-gold-row" }, h("span", {}, "Gold per attempt"), h("strong", {}, step.gold === null ? "Not known yet" : number(step.gold))),
    h("div", { class: "up-step-foot" }, "Cost of one attempt. " + pityText(step.failChance) + "; a failed attempt refunds 30% of materials.")
  );
}
function materialRows(entries) {
  return entries.map(item => h("div", { class: "up-material-row" },
    h("span", { class: "up-material-name" }, item.name),
    h("span", { class: "up-material-source" }, item.monster || item.type.replace(/_/g, " ")),
    h("strong", { class: "up-material-quantity" }, number(item.quantity))
  ));
}
function materialGroups(entries) {
  const groups = groupMaterialCosts(entries);
  if (!entries.length) return h("p", { class: "up-muted" }, "No materials required for this progression.");
  return h("div", { class: "up-material-groups" },
    ...groups.biomes.map(biome => h("section", { class: "up-biome" },
      h("div", { class: "up-biome-head" }, h("strong", {}, biome.name), h("span", {}, "Tier " + biome.tier)),
      ...biome.monsters.map(monster => h("div", { class: "up-monster" },
        h("div", { class: "up-monster-name" }, monster.name), ...materialRows(monster.materials)
      ))
    )),
    groups.other.length ? h("section", { class: "up-other" },
      h("div", { class: "up-biome-head" }, h("strong", {}, "Fragments and other materials")),
      ...materialRows(groups.other)
    ) : null
  );
}
function renderPathfinder() {
  const tier = pathfinder.awakened ? 6 : pathfinder.tier;
  const tierOptions = getTierOptions(data.recipes).map(item => ({ value: item.id, label: "T" + item.id + " · " + item.name }));
  const awakeningOptions = getAwakeningRankOptions(data.recipes).map(value => ({ value, label: "A" + value }));
  const selectorValue = pathfinder.awakened ? pathfinder.awakeningRank : pathfinder.tier;
  const selectorOptions = pathfinder.awakened ? awakeningOptions : tierOptions;
  const selectorLabel = pathfinder.awakened ? "Awakening" : "Rarity";
  const maxRank = pathfinder.awakened ? getAwakeningMaxLevel(data.recipes, pathfinder.awakeningRank) : getTierMaxRank(data.recipes, tier);
  pathfinder.rank = Math.max(0, Math.min(maxRank, pathfinder.rank));
  const controls = h("section", { class: "up-panel" },
    h("div", { class: "up-panel-title" }, "Select progression"),
    h("div", { class: "up-controls" },
      selectField(selectorLabel, selectorValue, selectorOptions, value => {
        if (pathfinder.awakened) {
          pathfinder.awakeningRank = value;
          pathfinder.rank = Math.min(pathfinder.rank, getAwakeningMaxLevel(data.recipes, value));
        } else {
          pathfinder.tier = value;
          pathfinder.rank = Math.min(pathfinder.rank, getTierMaxRank(data.recipes, value));
        }
        render();
      }),
      selectField("Rank", pathfinder.rank, rankOptions(maxRank), value => { pathfinder.rank = value; render(); })
    ),
    h("div", { class: "up-toggle-row" },
      h("label", { class: "up-check" },
        h("input", { type: "checkbox", checked: pathfinder.awakened, onchange: event => { pathfinder.awakened = event.target.checked; pathfinder.rank = 1; render(); } }),
        "Awakened"
      )
    ),
    h("label", { class: "up-slider-field" },
      h("span", { class: "up-rank-value" }, "Rank +" + pathfinder.rank),
      h("input", { class: "up-slider", type: "range", min: 0, max: maxRank, step: 1, value: pathfinder.rank, "aria-label": "Rank slider", onchange: event => { pathfinder.rank = Number(event.target.value); render(); } }),
      h("span", { class: "up-slider-range" }, "+0", "+" + maxRank)
    )
  );
  const steps = getPathfinderSteps(data.recipes, { tier, rank: pathfinder.rank, awakened: pathfinder.awakened, awakeningRank: pathfinder.awakeningRank });
  const costs = aggregateMaterialCosts(steps, data.materials, data.monsters, 1);
  const results = h("section", { class: "up-panel" },
    h("div", { class: "up-panel-title" }, "Selected upgrade"),
    steps.length ? h("div", { class: "up-step-list" }, ...steps.map(stepCard)) : h("p", { class: "up-muted" }, "Select a rank above +0 to view its upgrade recipe."),
    steps.length ? materialGroups(costs) : null
  );
  const coverage = data.manifest.coverage;
  const notes = h("p", { class: "up-data-note" },
    "Recipe snapshot: " + data.manifest.snapshotDate + ". Awakening coverage: A" +
    Math.min(...coverage.awakeningRanks) + "–A" + Math.max(...coverage.awakeningRanks) +
    "; no values beyond the captured range are inferred."
  );
  return h("div", { class: "up-view" }, controls, results, notes);
}
const attemptsText = value => (Math.round(value * 10) / 10).toLocaleString("en-US") + " attempts";
function scenarioCard(mode, title, scenario) {
  const active = calculator.mode === mode && scenario.available;
  return h("button", { type: "button", class: "up-scenario" + (scenario.available ? " is-available" : " is-unavailable") + (active ? " is-active" : ""), "aria-pressed": active, disabled: !scenario.available, onclick: () => { calculator.mode = mode; render(); } },
    h("div", { class: "up-scenario-title" }, title), h("p", {}, scenario.available ? scenario.label + " · " + attemptsText(scenario.attempts) : scenario.reason)
  );
}
function renderStepBreakdown(steps) {
  return h("details", { class: "up-breakdown" },
    h("summary", {}, "Recipe breakdown · " + steps.length + " steps"),
    h("div", { class: "up-breakdown-list" }, ...steps.map(step => h("div", { class: "up-breakdown-row" }, h("span", {}, step.label), h("strong", {}, percent(step.successChance) + " · " + pityText(step.failChance)))))
  );
}
const stageOf = (stages, pos) => stages.findIndex(s => s.kind === (pos.awakened ? "awaken" : "tier") && s.id === (pos.awakened ? pos.awakeningRank : pos.tier));
function clampTarget(stages) {
  const from = stageOf(stages, calculator.start), to = stageOf(stages, calculator.target);
  if (to < from || (to === from && calculator.target.rank < calculator.start.rank)) {
    calculator.target = { ...calculator.start };
  }
}
function positionRow(which, stages) {
  const pos = calculator[which];
  const isTarget = which === "target";
  const fromIndex = isTarget ? stageOf(stages, calculator.start) : -1;
  const kind = pos.awakened ? "awaken" : "tier";
  const choices = stages.map((s, i) => ({ s, i })).filter(({ s }) => s.kind === kind)
    .map(({ s, i }) => ({ value: s.id, label: s.kind === "tier" ? "T" + s.id + " · " + s.name : "Awakened " + s.id, disabled: isTarget && i < fromIndex }));
  const index = stageOf(stages, pos);
  const max = stages[index]?.max || 0;
  pos.rank = Math.min(max, Math.max(0, pos.rank));
  const minRank = isTarget && index === fromIndex ? calculator.start.rank : 0;
  const lockedOut = isTarget && calculator.start.awakened;
  const title = isTarget ? "Target" : "Starting";
  return h("div", { class: "up-position" },
    h("label", { class: "up-awake-check" + (lockedOut ? " is-locked" : "") },
      h("input", { type: "checkbox", checked: pos.awakened, disabled: lockedOut, onchange: event => {
        pos.awakened = event.target.checked; pos.rank = 0;
        if (!isTarget && pos.awakened) calculator.target.awakened = true;
        clampTarget(stages); render();
      } }),
      h("span", {}, "Awakened")),
    selectField(title + (pos.awakened ? " awakening" : " rarity"), pos.awakened ? pos.awakeningRank : pos.tier, choices, value => {
      if (pos.awakened) pos.awakeningRank = value; else pos.tier = value;
      if (!isTarget) clampTarget(stages);
      render();
    }),
    selectField(title + " rank", pos.rank, rankOptions(max, minRank), value => { pos.rank = value; if (!isTarget) clampTarget(stages); render(); })
  );
}
function renderCalculator() {
  const stages = getProgressionStages(data.recipes);
  clampTarget(stages);
  const controls = h("section", { class: "up-panel" },
    h("div", { class: "up-panel-title" }, "Upgrade setup"),
    h("p", { class: "up-awake-hint" }, "Check Awakened for items past T6."),
    h("div", { class: "up-position-list" }, positionRow("start", stages), positionRow("target", stages)),
    h("div", { class: "up-quantity-row" },
      h("label", { class: "up-field" },
        h("span", {}, "Identical items"),
        h("input", { class: "up-input", type: "number", min: 1, max: 11, step: 1, value: calculator.quantity, onchange: event => { calculator.quantity = Math.max(1, Math.min(11, Math.floor(Number(event.target.value) || 1))); render(); } })
      ),
      h("span", { class: "up-quantity-hint" }, "Choose 1–11 identical items.")
    )
  );
  let result;
  try {
    result = calculateUpgrade(data.recipes, data.materials, data.monsters, calculator.start, calculator.target, calculator.quantity);
  } catch (error) {
    return h("div", { class: "up-view" }, controls, h("section", { class: "up-panel" }, h("p", { class: "up-error" }, error.message)));
  }
  if (!result[calculator.mode]?.available) calculator.mode = "lowest";
  const summaries = h("div", { class: "up-scenario-grid" },
    scenarioCard("lowest", "Lowest", result.lowest),
    scenarioCard("expected", "Expected", result.expected),
    scenarioCard("highest", "Highest", result.highest)
  );
  const resultPanel = h("section", { class: "up-panel" },
    h("div", { class: "up-panel-title" }, "Gold and materials · " + result.quantity + " item" + (result.quantity === 1 ? "" : "s")),
    result.steps.length ? h("div", {}, summaries, goldLine(result[calculator.mode].gold), materialGroups(result[calculator.mode].materials), renderStepBreakdown(result.steps)) : h("p", { class: "up-muted" }, "Choose a target above your starting progression to calculate materials.")
  );
  return h("div", { class: "up-view" }, controls, resultPanel);
}
function render() {
  body.replaceChildren(h("div", { class: "up-shell" }, tabBar(), activeTab === "pathfinder" ? renderPathfinder() : renderCalculator()));
}
async function start() {
  body.replaceChildren(h("p", { class: "up-loading" }, "Loading upgrade data…"));
  try { data = await loadPathfinderData(); render(); }
  catch (error) { body.replaceChildren(h("div", { class: "up-error" }, "Upgrade tools could not load: " + error.message)); }
}
start();
