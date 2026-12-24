/**
 * Writes public/data/path-<LENS>.json: each lens's live packs in Path order,
 * straight from content/ (which is generated from docs/ — nothing is edited here).
 * Run before every build (package.json "prebuild").
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { LENSES } from "../lib/content/schemas";
import { loadJourneyPacks, loadPath } from "../lib/content/load";

mkdirSync("public/data", { recursive: true });
for (const lens of LENSES) {
  const path = loadPath(lens);
  writeFileSync(`public/data/path-${lens}.json`, JSON.stringify(path));
  console.log(`path-${lens}.json: ${path.length} packs`);
}
writeFileSync("public/data/journeys.json", JSON.stringify(loadJourneyPacks()));
console.log(`journeys.json: ${loadJourneyPacks().length} packs`);
