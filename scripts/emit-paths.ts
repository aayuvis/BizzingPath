/**
 * Writes public/data/path-<LENS>.json: each lens's live packs in Path order,
 * straight from content/ (which is generated from docs/ — nothing is edited here).
 * And data/library/titles.json: what a Library card says.
 * Run before every build (package.json "prebuild").
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { LENSES } from "../lib/content/schemas";
import { titles } from "../lib/library-titles";
import { loadJourneyPacks, loadPath } from "../lib/content/load";

mkdirSync("public/data", { recursive: true });
for (const lens of LENSES) {
  const path = loadPath(lens);
  writeFileSync(`public/data/path-${lens}.json`, JSON.stringify(path));
  console.log(`path-${lens}.json: ${path.length} packs`);
}
writeFileSync("public/data/journeys.json", JSON.stringify(loadJourneyPacks()));
console.log(`journeys.json: ${loadJourneyPacks().length} packs`);
const list = titles();
writeFileSync("data/library/titles.json", `{\n${Object.entries(list).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
console.log(`titles.json: ${Object.keys(list).length} in the Library`);
