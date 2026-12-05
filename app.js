import {
  PATHFINDER_ML_BIOMES,
  PATHFINDER_ML_MAX,
  calculatePathfinderMlXp,
  readPathfinderMlXp,
  savePathfinderMlXp
} from "./src/ml-xp.js";

const root = document.querySelector("#app");
const esc = value => String(value).replace(/[&<>"']/g, ch => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[ch]));
const fmt = n => Math.round(n).toLocaleString("en-US");
const displayKills = n => Math.round(n < 1000 ? n : Math.round(n / 10) * 10).toLocaleString("en-US");
let plan = readPathfinderMlXp();

function commit(patch) {
  plan = savePathfinderMlXp({ ...plan, ...patch });
  render();
}

function render() {
  plan = readPathfinderMlXp();
  const m = calculatePathfinderMlXp(plan);
  const regular = m.variants[1];
  const quick = [1, 5, 10, 25, 50].map(d =>
    `<button class="quick" data-action="add" data-value="${d}" aria-pressed="${plan.target === Math.min(plan.level + d, PATHFINDER_ML_MAX)}">+${d}</button>`
  ).join("") + `<button class="quick" data-action="end" aria-pressed="${plan.target === PATHFINDER_ML_MAX}">ML 500</button>`;
  const biomeOptions = PATHFINDER_ML_BIOMES.map(b =>
    `<option value="${b.id}" ${b.id === plan.biome ? "selected" : ""} ${b.unlockMl > plan.level ? "disabled" : ""}>${esc(b.name)}${b.unlockMl > plan.level ? " · unlocks ML " + b.unlockMl : ""}</option>`
  ).join("");
  const route = plan.farmMode === "auto"
    ? (m.zones.length ? m.zones.map(z => esc(z.name)).join(" → ") : esc(m.biome.name))
    : esc(m.biome.name) + " (fixed)";
  const cards = m.variants.map(v => `
    <article class="monster-card monster-${v.id}">
      <div class="monster-title"><span>${v.id === "weak" ? "−" : v.id === "strong" ? "+" : "◆"}</span><div><small>${esc(v.delta)}</small><strong>${esc(v.label)}</strong></div></div>
      <div class="monster-eta"><small>Ideal ETA</small><strong>≈${esc(v.etaDisplay)}</strong></div>
      <div class="monster-kills">≈${displayKills(v.kills)} <small>kills</small></div>
    </article>`).join("");
  root.innerHTML = `
    <main class="shell">
      <header class="masthead">
        <a class="brand" href="./" aria-label="Arcana Lite home">ARCANA <span>LITE</span></a>
        <span class="version">PATHFINDER TOOL</span>
      </header>
      <section class="intro">
        <p class="eyebrow">PROGRESSION PLANNER</p>
        <h1>Monster Level XP</h1>
        <p>Estimate the XP, qualifying kills and ideal time between two Monster Levels.</p>
      </section>
      <section class="panel controls" aria-label="Planner controls">
        <div class="level-grid">
          <label>Current ML<input type="number" min="1" max="500" step="1" inputmode="numeric" data-field="level" value="${plan.level}"></label>
          <span class="level-arrow" aria-hidden="true">→</span>
          <label>Target ML<input type="number" min="${plan.level}" max="500" step="1" inputmode="numeric" data-field="target" value="${plan.target}"></label>
        </div>
        <div class="quick-wrap"><span class="field-caption">QUICK TARGET</span><div class="quick-row">${quick}</div></div>
        <details class="fold">
          <summary>Current level progress <span id="progress-summary">${plan.progress ? plan.progress + "%" : "Optional"}</span></summary>
          <div class="fold-body">
            <label for="progress">Progress toward ML ${plan.level + 1}</label>
            <div class="range-line"><input id="progress" type="range" min="0" max="99" value="${plan.progress}" data-field="progress"><strong id="progress-value">${plan.progress}%</strong></div>
            <div class="range-ends"><span>0%</span><span>99%</span></div>
          </div>
        </details>
        <details class="fold">
          <summary>Farming settings <span>${plan.farmMode === "auto" ? "Auto zones" : "Fixed biome"}</span></summary>
          <div class="fold-body">
            <label>Biome progression
              <select data-field="farmMode">
                <option value="auto" ${plan.farmMode === "auto" ? "selected" : ""}>Auto · highest unlocked each level</option>
                <option value="fixed" ${plan.farmMode === "fixed" ? "selected" : ""}>Farm one biome throughout</option>
              </select>
            </label>
            ${plan.farmMode === "fixed" ? `<label>Farming biome<select data-field="biome">${biomeOptions}</select></label>` : ""}
            <p>Auto follows biome unlocks. Use a fixed biome if you cannot one-shot the newly unlocked monsters.</p>
          </div>
        </details>
      </section>
      <section class="results" aria-live="polite">
        <div class="hero panel">
          <div class="hero-top"><span>ML ${m.level} → ${m.target}</span><span>1 QUALIFYING KILL / SEC · IDEAL</span></div>
          <div class="hero-grid">
            <div><small>ESTIMATED TIME · REGULAR MONSTERS</small><strong class="hero-time">≈${esc(regular.etaDisplay)}</strong></div>
            <div class="hero-stats">
              <div><small>TOTAL ML XP</small><strong>≈${esc(m.requiredDisplay)}</strong></div>
              <div><small>ESTIMATED KILLS</small><strong>≈${displayKills(regular.kills)}</strong></div>
            </div>
          </div>
        </div>
        ${m.earlyEstimated ? `<p class="notice"><strong>Early ML estimates.</strong> ${m.sparseEstimated ? "ML 43–183 is interpolated between limited player observations; results may differ from the game." : "Low-level results use player reports and fitted values between observations."}</p>` : ""}
        <div class="section-heading"><div><h2>Monster comparison</h2><p>Full journey · ${m.levels} levels</p></div><span>−10% / NORMAL / +10%</span></div>
        <div class="monster-grid">${cards}</div>
        <div class="route panel"><span>FARMING ROUTE</span><strong>${route}</strong></div>
        ${m.isComplete ? '<p class="notice">You are already at the target Monster Level. Choose a higher target to estimate additional progress.</p>' : ""}
        ${!m.modifiersAvailable ? '<p class="fine">The first two biomes do not receive the ±10% monster-position bonuses.</p>' : ""}
        <p class="disclaimer">Estimates assume one-shotting at each selected ML, starting ${m.progress ? m.progress + "% through your current level" : "at 0% progress"}. Ideal ETA uses one ML XP-awarding kill per second without downtime. Automatic biome progression assumes you can one-shot in each newly unlocked biome. Actual times vary; Frenzy kills do not award ML XP. XP requirements are screenshot-based estimates, not an exact server formula.</p>
      </section>
      <footer><span>ARCANA LITE</span><span>LOCAL-ONLY · NO ACCOUNT REQUIRED</span></footer>
    </main>`;
}

document.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const current = readPathfinderMlXp();
  if (button.dataset.action === "add") commit({ target: Math.min(current.level + Number(button.dataset.value), PATHFINDER_ML_MAX) });
  if (button.dataset.action === "end") commit({ target: PATHFINDER_ML_MAX });
});

document.addEventListener("change", event => {
  const field = event.target.dataset?.field;
  if (!field) return;
  const value = event.target.value;
  if (field === "level") {
    const next = Math.max(1, Math.min(500, Math.trunc(Number(value) || 1)));
    commit({ level: next, target: Math.max(next, plan.target) });
  } else if (field === "target") {
    commit({ target: value });
  } else if (field === "progress") {
    commit({ progress: value });
  } else {
    commit({ [field]: value });
  }
});

document.addEventListener("input", event => {
  if (event.target.dataset?.field !== "progress") return;
  const value = event.target.value;
  const output = document.querySelector("#progress-value");
  const summary = document.querySelector("#progress-summary");
  if (output) output.textContent = value + "%";
  if (summary) summary.textContent = value + "%";
});

render();
