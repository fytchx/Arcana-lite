import { mountPage } from "../../core/shell.js";
import { h } from "../../core/ui.js";
import { loadPathfinderData } from "./data.js";
import {
  aggregateMaterialCosts, calculateUpgrade, getAwakeningMaxLevel, getAwakeningRankOptions,
  getPathfinderSteps, getTierMaxRank, getTierOptions, groupMaterialCosts, pityStepModel
} from "./engine.js";

const { body } = mountPage();
const params = new URLSearchParams(location.search);
let activeTab = params.get("tab") === "calculator" ? "calculator" : "pathfinder";
let data = null;
const pathfinder = { tier: 1, rank: 1, awakened: false, awakeningRank: 1 };
const calculator = { startTier: 1, startRank: 0, targetTier: 4, targetRank: 0, quantity: 1, mode: "expected" };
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
function stepCard(step) {
  return h("section", { class: "up-step-card" },
    h("div", { class: "up-step-head" }, h("strong", {}, step.label), h("span", { class: "up-chance" }, percent(step.successChance))),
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
function renderCalculator() {
  const startMax = getTierMaxRank(data.recipes, calculator.startTier);
  const targetMax = getTierMaxRank(data.recipes, calculator.targetTier);
  calculator.startRank = Math.min(startMax, Math.max(0, calculator.startRank));
  calculator.targetRank = Math.min(targetMax, Math.max(0, calculator.targetRank));
  const minimumTargetRank = calculator.startTier === calculator.targetTier ? calculator.startRank : 0;
  if (calculator.targetRank < minimumTargetRank) calculator.targetRank = minimumTargetRank;
  const tiers = getTierOptions(data.recipes);
  const tierChoices = tiers.map(item => ({ value: item.id, label: "T" + item.id + " · " + item.name }));
  const targetChoices = tiers.map(item => ({ value: item.id, label: "T" + item.id + " · " + item.name, disabled: item.id < calculator.startTier }));
  const controls = h("section", { class: "up-panel" },
    h("div", { class: "up-panel-title" }, "Upgrade setup"),
    h("div", { class: "up-controls up-controls-wide" },
      selectField("Starting rarity", calculator.startTier, tierChoices, value => { calculator.startTier = value; if (calculator.targetTier < value) calculator.targetTier = value; calculator.startRank = Math.min(calculator.startRank, getTierMaxRank(data.recipes, value)); if (calculator.targetTier === value) calculator.targetRank = Math.max(calculator.startRank, calculator.targetRank); render(); }),
      selectField("Starting rank", calculator.startRank, rankOptions(startMax), value => { calculator.startRank = value; if (calculator.targetTier === calculator.startTier && calculator.targetRank < value) calculator.targetRank = value; render(); }),
      selectField("Target rarity", calculator.targetTier, targetChoices, value => { calculator.targetTier = value; calculator.targetRank = Math.max(calculator.targetRank, value === calculator.startTier ? calculator.startRank : 0); calculator.targetRank = Math.min(calculator.targetRank, getTierMaxRank(data.recipes, value)); render(); }),
      selectField("Target rank", calculator.targetRank, rankOptions(targetMax, minimumTargetRank), value => { calculator.targetRank = value; render(); })
    ),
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
    result = calculateUpgrade(data.recipes, data.materials, data.monsters,
      { tier: calculator.startTier, rank: calculator.startRank },
      { tier: calculator.targetTier, rank: calculator.targetRank }, calculator.quantity);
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
    h("div", { class: "up-panel-title" }, "Materials · " + result.quantity + " item" + (result.quantity === 1 ? "" : "s")),
    result.steps.length ? h("div", {}, summaries, materialGroups(result[calculator.mode].materials), renderStepBreakdown(result.steps)) : h("p", { class: "up-muted" }, "Choose a target above your starting progression to calculate materials.")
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
