async function readJson(name) {
  const url = new URL("../../data/pathfinder/" + name, import.meta.url);
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) throw new Error("Could not load Pathfinder data (" + name + ", HTTP " + response.status + ").");
  return response.json();
}
export async function loadPathfinderData() {
  const [manifest, recipes, materials, monsters] = await Promise.all([
    readJson("manifest.json"), readJson("recipes.json"), readJson("materials.json"), readJson("monsters.json")
  ]);
  if (manifest.schemaVersion !== 1 || !recipes.tiers || !materials || !monsters) throw new Error("Pathfinder data files are incomplete or use an unsupported schema.");
  return { manifest, recipes, materials, monsters };
}
