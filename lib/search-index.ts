/** Builds the search's index from the lessons, films and steps themselves (scripts/emit-paths.ts). Reads files. */
import { loadJourneyPacks, loadPath } from "./content/load";
import { LENSES, type LessonPack } from "./content/schemas";
import { COURSES, US_DAYS } from "./course";
import { films } from "./films";
import { videos } from "./free";
import { PLAN } from "./interview";
import { HUNT } from "./jobs";
import { LISTED } from "./library";
import { stems, type Index } from "./search";
import { STYLE_STEPS } from "./style";

/** Every line of text in a thing, whatever its shape. */
const lines = (x: unknown): string[] => (typeof x === "string" ? [x] : Array.isArray(x) ? x.flatMap(lines) : x && typeof x === "object" ? Object.values(x).flatMap(lines) : []);
/** What it keeps coming back to: words said at least `n` times, the most said first. */
const often = (text: string, skip: Set<string>, n: number, most = 45) => {
  const c = new Map<string, number>();
  for (const s of stems(text)) if (s.length > 1 && !skip.has(s)) c.set(s, (c.get(s) ?? 0) + 1);
  return [...c].filter(([, k]) => k >= n).sort((a, b) => b[1] - a[1]).slice(0, most).map(([s]) => s);
};
const entry = (strong: string[], rest: string, n = 2): [string, string] => { const a = new Set(stems(strong.join(" "))); return [[...a].join(" "), often(rest, a, n).join(" ")]; };

export function searchIndex(): Index {
  const out: Index = {}, byItem = new Map<string, LessonPack[]>();
  for (const p of [...LENSES.flatMap((l) => loadPath(l)), ...loadJourneyPacks()]) byItem.set(p.itemId, [...(byItem.get(p.itemId) ?? []), p]);
  for (const [id, packs] of byItem) if (LISTED[id]) out[id] = entry(
    packs.map((p) => p.title),
    packs.map((p) => lines([p.hook, p.cards.map((c) => [c.title, c.body, c.bullets, c.whatToDo]), p.phrases.map((x) => x.text), p.story.title, p.story.body]).join(" ")).join(" "),
    packs.length + 2, // said in every country's version, not in passing
  );
  const info = new Map(films().map((f) => [f.id, `${f.chapter} ${f.level.replace(/^Level \d+ · /, "")}`]));
  for (const v of videos()) out[`v:${v.id}`] = entry([v.title, v.line, info.get(v.id) ?? "", ...v.lessons.map((i) => LISTED[i]?.t ?? "")], [v.ask?.q ?? "", ...v.words.map((w) => w.text)].join(" "));
  const step = (room: string, s: { id: string; title: string }) => { if (LISTED[`${room}:${s.id}`]) out[`${room}:${s.id}`] = entry([s.title, { jobs: "job search", interview: "interview job", accent: "accent pronunciation sound", americanisms: "sayings english phrase american", style: "work style" }[room]!], lines(s).join(" ")); };
  for (const s of HUNT.steps) step("jobs", s);
  for (const s of PLAN.steps) step("interview", s);
  for (const s of COURSES.accent.days) step("accent", s);
  for (const s of US_DAYS) step("americanisms", s);
  for (const s of STYLE_STEPS) step("style", s);
  return out;
}
