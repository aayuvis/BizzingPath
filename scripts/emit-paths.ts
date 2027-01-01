/**
 * Writes public/data/path-<LENS>.json: each lens's live packs in Path order,
 * straight from content/ (which is generated from docs/ — nothing is edited here).
 * And data/library/titles.json: what a Library card says.
 * Run before every build (package.json "prebuild").
 */
import { SITUATIONS } from "../lib/coach/guide";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { LENSES } from "../lib/content/schemas";
import { guides, lessons, videos } from "../lib/free";
import { titles } from "../lib/library-titles";
import { searchIndex } from "../lib/search-index";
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
// What each short name in the counts is called, for Uprooters Studio (lib/usage.ts).
const names: Record<string, string> = Object.fromEntries(Object.entries(list).map(([k, v]) => [k, v.t]));
const json = <T,>(f: string) => JSON.parse(readFileSync(f, "utf8")) as T;
type Named = { id: string; title: string };
for (const j of [...json<{ programs: Named[] }>("data/library/programs.json").programs, ...json<{ journeys: Named[] }>("data/journeys/journeys.json").journeys]) names[`program:${j.id}`] ??= j.title;
for (const x of json<Named[]>("data/tools/tools.json")) names[`tool:${x.id}`] = x.title;
for (const m of json<{ id: string; name: string }[]>("data/coach/moments.json")) names[`talk:${m.id}`] = m.name;
for (const l of lessons()) names[`read:${l.slug}`.slice(0, 48)] = l.q;
for (const v of videos()) names[`read:${v.id}`] = v.title;
for (const g of guides()) names[`read:${g.slug}`.slice(0, 48)] = g.q;
writeFileSync("public/data/search.json", JSON.stringify(searchIndex()));
for (const s of SITUATIONS) names[`ask:${s.at.replace("/", "-")}`] = s.pill;
writeFileSync("public/data/names.json", JSON.stringify(names));
writeFileSync("data/library/titles.json", `{\n${Object.entries(list).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
console.log(`titles.json: ${Object.keys(list).length} in the Library`);
