/** Builds data/library/titles.json from the things themselves (scripts/emit-paths.ts writes it; tests/unit/library.test.ts holds it fresh). Reads files. */
import { loadFramework, loadJourneyPacks, loadPath } from "./content/load";
import { LENSES, type Lens } from "./content/schemas";
import { films, toons } from "./films";
import { PLAN } from "./interview";
import { HUNT } from "./jobs";
import type { Title } from "./library";

/** The steps have no pictures of their own: each borrows a lesson's. */
const PIC: Record<string, string> = { profile: "2.10", search: "2.9", person: "2.6", head: "2.2", nets: "3.6", room: "0.8", apply: "1.9", ad: "1.8", stories: "3.2", aloud: "4.1", push: "4.5", day: "0.7" };
export function titles(): Record<string, Title> {
  const out: Record<string, Title> = {};
  const paths = LENSES.map((l) => [l, loadPath(l)] as const);
  for (const { id } of loadFramework().items) {
    const by = paths.flatMap(([l, path]) => { const p = path.find((x) => x.itemId === id); return p ? [[l, p.title] as [Lens, string]] : []; });
    if (by.length !== LENSES.length) continue; // only what everyone can open
    const n = (s: string) => by.filter(([, x]) => x === s).length, t = by.map(([, s]) => s).sort((a, b) => n(b) - n(a))[0];
    const own = by.filter(([, s]) => s !== t);
    out[id] = { t, img: `/art/scene-${id}.webp`, ...(own.length && { by: Object.fromEntries(own) }) };
  }
  for (const p of loadJourneyPacks()) out[p.itemId] = { t: p.title, img: `/art/scene-${p.itemId}.webp` };
  for (const v of [...toons(), ...films()]) out[`v:${v.id}`] = { t: v.title, img: `/watch/img/${v.poster}.webp`, min: Math.max(1, Math.round(v.dur / 60)) };
  for (const s of HUNT.steps) out[`jobs:${s.id}`] = { t: s.title, img: `/art/scene-${PIC[s.id]}.webp`, min: s.min };
  for (const s of PLAN.steps) out[`interview:${s.id}`] = { t: s.title, img: `/art/scene-${PIC[s.id]}.webp`, min: s.min };
  return out;
}
