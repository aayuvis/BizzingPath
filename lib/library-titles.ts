/** Builds data/library/titles.json from the things themselves (scripts/emit-paths.ts writes it; tests/unit/library.test.ts holds it fresh). Reads files. */
import { loadFramework, loadJourneyPacks, loadPath } from "./content/load";
import { LENSES, type Lens, type LessonPack } from "./content/schemas";
import { COURSES, MINUTES, US_DAYS } from "./course";
import { films, toons } from "./films";
import { PLAN } from "./interview";
import { HUNT } from "./jobs";
import type { Title } from "./library";
import { STYLE_STEPS } from "./style";
import { compose } from "./sessions/compose";

/** The steps have no pictures of their own: each borrows a lesson's. */
const PIC: Record<string, string> = { profile: "2.10", search: "2.9", person: "2.6", head: "2.2", nets: "3.6", room: "0.8", apply: "1.9", ad: "1.8", stories: "3.2", aloud: "4.1", push: "4.5", day: "0.7" };
const SOUND: Record<string, string> = { R: "1.1", "T and D": "1.4", TH: "0.6", "V and W": "1.5", L: "0.4", "F, P and B": "1.11", "Z, SH and J": "2.6", Vowels: "3.2", Endings: "3.6", Beats: "4.1" };
/** As long as Today says it is; the middle one where countries differ. */
const minutes = (packs: LessonPack[]) => {
  const all = packs.map((p) => Math.max(1, Math.ceil(compose("commute", [p], { packId: p.id, cardsDone: 0, quizDone: 0 }).seconds / 60))).sort((a, b) => a - b);
  return all[Math.floor(all.length / 2)];
};
export function titles(): Record<string, Title> {
  const out: Record<string, Title> = {};
  const paths = LENSES.map((l) => [l, loadPath(l)] as const);
  for (const { id } of loadFramework().items) {
    const by = paths.flatMap(([l, path]) => { const p = path.find((x) => x.itemId === id); return p ? [[l, p.title] as [Lens, string]] : []; });
    if (by.length !== LENSES.length) continue; // only what everyone can open
    const n = (s: string) => by.filter(([, x]) => x === s).length, t = by.map(([, s]) => s).sort((a, b) => n(b) - n(a))[0];
    const own = by.filter(([, s]) => s !== t);
    out[id] = { t, img: `/art/scene-${id}.webp`, min: minutes(paths.flatMap(([, path]) => path.filter((x) => x.itemId === id))), ...(own.length && { by: Object.fromEntries(own) }) };
  }
  for (const p of loadJourneyPacks()) out[p.itemId] = { t: p.title, img: `/art/scene-${p.itemId}.webp`, min: minutes([p]) };
  for (const v of [...toons(), ...films()]) out[`v:${v.id}`] = { t: v.title, img: `/watch/img/${v.poster}.webp`, min: Math.max(1, Math.round(v.dur / 60)) };
  for (const s of HUNT.steps) out[`jobs:${s.id}`] = { t: s.title, img: `/art/scene-${PIC[s.id]}.webp`, min: s.min };
  for (const s of PLAN.steps) out[`interview:${s.id}`] = { t: s.title, img: `/art/scene-${PIC[s.id]}.webp`, min: s.min };
  for (const d of COURSES.accent.days) out[`accent:${d.id}`] = { t: d.title, img: `/art/scene-${SOUND[d.set!]}.webp`, min: MINUTES };
  for (const d of US_DAYS) out[`americanisms:${d.id}`] = { t: d.title, img: `/art/scene-${d.photo}.webp`, min: MINUTES };
  for (const s of STYLE_STEPS) out[`style:${s.id}`] = { t: s.title, img: `/art/scene-${s.photo}.webp`, min: s.min };
  return out;
}
