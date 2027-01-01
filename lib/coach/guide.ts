/** The coach's first question, and where each answer leads: two taps, or a sentence, to the right talk, lesson, program or video. The words are in data/coach/guide.json. Pure. */
import { z } from "zod";
import raw from "@/data/coach/guide.json";
import type { Lens } from "@/lib/content/schemas";
import { sessionOf, type Session } from "@/lib/library";
import { rank, type Index } from "@/lib/search";
import { think, type Net } from "./net";
import { MOMENTS, momentOf, type Moment } from "./moments";

const t = z.string().min(2), id = z.string().regex(/^[a-z]+$/);
/** One situation. `pill`: its short name; `for`: who is likely to need it (lib/coach/likely.ts). */
const Sit = z.strictObject({ id, label: t, pill: t.max(26), line: t.max(90), refs: z.array(t).min(2).max(3), for: z.string().regex(/^([eikwrlt]:[a-z.-]+( |$))*$/) });
const Opt = z.union([
  /** a room full of talks */
  z.strictObject({ id, label: t, group: t }),
  /** one thing to start with, and what comes after it */
  Sit,
]);
export const Guide = z.strictObject({
  ask: t, hint: t, likely: t, any: t, areas: t, then: t, found: t, closest: t, none: t, nothing: t, all: t, more_: t, crisis: t,
  needs: z.array(z.strictObject({ id, label: t.max(36), q: t, opts: z.array(Opt).length(6) })).length(8),
  /** situations only the search and the pills lead to */
  more: z.array(Sit),
});
export const GUIDE = Guide.parse(raw);
export type Need = (typeof GUIDE.needs)[number];

const MORE: Need = { id: "more", label: "", q: "", opts: GUIDE.more };
/** Every situation, by its address. */
export interface Situation { at: string; label: string; pill: string; line: string; refs: string[]; for: string }
export const SITUATIONS: Situation[] = [...GUIDE.needs, MORE].flatMap((n) => n.opts.flatMap((o) => ("refs" in o ? [{ ...o, at: `${n.id}/${o.id}` }] : [])));
const byAt = new Map(SITUATIONS.map((s) => [s.at, s]));
export const situation = (where: string) => byAt.get(where);

/** "#grow/money" → what was picked. An address that doesn't exist is the first question. */
export function at(hash: string): { need?: Need; opt?: Need["opts"][number] } {
  const [a, b] = hash.replace(/^#/, "").split("/"), need = [...GUIDE.needs, MORE].find((n) => n.id === a), opt = need?.opts.find((o) => o.id === b);
  return need === MORE && !opt ? { need: undefined, opt } : { need, opt };
}
/** The interview's talk has a plan around it (/interview). */
export const talkHref = (m: Moment) => (m.id === "interview" ? "/interview" : `/coach/up/${m.id}`);
/** "t:raise" is a talk with the coach; everything else is the Library's. */
export function thing(ref: string, lens: Lens): Session | null {
  if (!ref.startsWith("t:")) return sessionOf(ref, lens);
  const m = momentOf(ref.slice(2));
  return m ? { ref, kind: "talk", title: m.name, img: `/art/${m.photo}.webp`, href: talkHref(m) } : null;
}
/** What a talk is about, for the search: its name, and what people pick when they're in it. */
const TALKS = MOMENTS.map((m) => ({ ref: `t:${m.id}`, title: m.name, strong: [m.short, ...m.start.opts.map((o) => o.label), ...m.worry.opts.map((o) => o.label)].join(" ") }));

/** What the net calls a thing → the situation it stands for. */
const ofClass = (id: string) => (id.startsWith("s:") ? byAt.get(id.slice(2)) : GUIDE.more.map((o) => byAt.get(`more/${o.id}`)!).find((s) => s.refs[0] === id));
export const SURE = 0.4, MAYBE = 0.06;
export interface Reply { /** it is this */ is?: Situation; /** or one of these */ near: Situation[]; /** things in the app that are about it */ list: Session[] }

/**
 * What someone typed: the net says what it sounds like, the search what the app has about those words.
 * Sure enough: one answer, and the next guesses small. Not sure: it asks which one is closest. Without the net (offline), the search alone.
 */
export function reply(typed: string, lens: Lens, net?: Net, index?: Index): Reply {
  const text = typed.trim(), heard = net ? think(text, net) : [], loose = text.includes(" ");
  const sits = heard.filter((h) => h.p >= MAYBE).slice(0, 5).flatMap((h) => ofClass(h.id) ?? []);
  const own = net ? [] : SITUATIONS.map((s) => ({ ref: `s:${s.at}`, title: `${s.label} ${s.pill}`, strong: s.line }));
  const got = rank(text, lens, index, [...TALKS, ...own], loose).slice(0, 8);
  if (!sits.length) sits.push(...got.filter((r) => r.startsWith("s:")).slice(0, 4).flatMap((r) => byAt.get(r.slice(2)) ?? []));
  const is = net ? (heard[0]?.p >= SURE ? sits[0] : undefined) : sits[0];
  const refs = [...(is?.refs ?? []), ...got.filter((r) => !r.startsWith("s:"))];
  return { is, near: sits.filter((s) => s !== is), list: [...new Set(refs)].slice(0, is ? 5 : 4).flatMap((r) => thing(r, lens) ?? []) };
}
export const inDanger = (text: string) => /suicid|kill (myself|me)\b|end (my life|it all)|hurt(ing)? myself|don.?t want to (live|be alive)|self.?harm/i.test(text);
