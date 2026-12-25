/** Coach, "Coming up": a hard talk on a real day. The words are in data/coach/moments.json. */
import { z } from "zod";
import chat from "@/data/coach/chat.json";
import raw from "@/data/coach/moments.json";
import type { Voice } from "@/lib/speech/clips";
import type { Lens } from "@/lib/content/schemas";

const t = z.string().min(2);
/** In a line you say, {braces} mark what to swap for your own. */
const line = z.string().regex(/^[^{}]*(\{[^{}]+\}[^{}]*)*$/);
const After = z.strictObject({ q: t, opts: z.array(z.strictObject({ id: t, label: t, next: t })).length(3).or(z.array(z.strictObject({ id: t, label: t, next: t })).length(4)) });
export const Moments = z.array(z.strictObject({
  id: t, name: t, short: t, group: t, photo: t, pos: t.optional(), face: t,
  /** The first tap picks the first line. */
  start: z.strictObject({ q: t, opts: z.array(z.strictObject({ id: t, label: t, say: line.min(20), note: t.optional() })).length(4) }),
  /** The second tap picks the advice, and which replies come first. */
  worry: z.strictObject({ q: t, opts: z.array(z.strictObject({ id: t, label: t, tip: t, first: z.array(t).length(2) })).length(4) }),
  /** What they may say, and your answer; the answer most of us would give, and how it's taken. No words: there is nothing to say, and the note says what to do. */
  replies: z.array(z.strictObject({ id: t, they: t, you: line, note: t.optional(), slip: t, why: t }).refine((r) => r.you || r.note, "a reply needs words or a note")).min(6),
  bring: z.array(t).length(3), avoid: z.array(t).length(3),
  /** What to have in hand when you walk out. */
  leave: t,
  /** How to get the time, when there is no day yet. */
  book: line.optional(), wear: t.optional(),
  /** The lesson to rehearse with, and the row of its comparison that matters here, per home country. */
  lesson: t, home: z.strictObject({ IN: z.number(), CN: z.number(), DE: z.number(), JP: z.number(), KR: z.number(), US: z.number() } satisfies Record<Lens, z.ZodNumber>),
  well: After, mixed: After,
})).length(20);
export const MOMENTS = Moments.parse(raw);
export type Moment = (typeof MOMENTS)[number];
/** The rooms they happen in, in the order of the data. */
export const GROUPS = [...new Set(MOMENTS.map((m) => m.group))];
export const momentOf = (id: string) => MOMENTS.find((m) => m.id === id);

/** What is kept, on this device: taps and days, never a word typed. Days are dayNumber(). */
export type How = "well" | "mixed";
export interface Entry { id: string; picks: [string, string]; due: number | null; at: number; how?: How; what?: string }
export const NO_ENTRIES: Entry[] = [];
const KEEP = 40;
/** The one being prepared (or just talked about) for this moment. */
export const current = (all: Entry[], id: string) => all.findLast((e) => e.id === id);
/** Preparing it again after it's over starts a new one; until then the same one changes. */
export function plan(all: Entry[], e: Entry): Entry[] {
  const now = current(all, e.id);
  return [...all.filter((x) => x !== now || !!x.how), e].slice(-KEEP);
}
const change = (all: Entry[], id: string, by: Partial<Entry>) => { const now = current(all, id); return now ? all.map((x) => (x === now ? { ...x, ...by } : x)) : all; };
export const moveTo = (all: Entry[], id: string, due: number | null) => change(all, id, { due });
export const wentHow = (all: Entry[], id: string, how: How, what?: string) => change(all, id, { how, what });
export const drop = (all: Entry[], id: string) => all.filter((x) => x !== current(all, id) || !!x.how);
/** "It hasn't happened": asked again in three days, which is the day after its new day. */
export const notYet = (all: Entry[], id: string, today: number) => moveTo(all, id, today + 2);

export const isOver = (e: Entry, today: number) => !e.how && e.due !== null && today > e.due;
/** Still open, soonest first: what's over and unanswered, then what's coming, then what has no day. */
export const open = (all: Entry[]) => all.filter((e) => !e.how && momentOf(e.id)).sort((a, b) => (a.due ?? 1e9) - (b.due ?? 1e9));

/** What two taps give you. */
export function planOf(m: Moment, [start, worry]: readonly [string, string]) {
  const s = m.start.opts.find((o) => o.id === start) ?? m.start.opts[0], w = m.worry.opts.find((o) => o.id === worry) ?? m.worry.opts[0];
  const first = w.first.map((id) => m.replies.find((r) => r.id === id)!);
  return { say: s.say, note: s.note, tip: w.tip, replies: [...first, ...m.replies.filter((r) => !first.includes(r))] };
}
/** Two of a comparison's columns: what's done at home, and what to do here. Some tables name the situation first, or say how it's read in between. */
export function homeLine(c: { columns: string[]; rows: string[][] }, row: number): [string, string][] | undefined {
  const r = c.rows[row];
  return r && [c.columns[0] === "Situation" ? 1 : 0, r.length - 1].map((i) => [c.columns[i], r[i]]);
}
/** What the coach says between the lines. */
export const CHAT = chat;
/** The two answers to pick from; the good one has no favorite place. */
export function choices(r: Moment["replies"][number], at: number): { text: string; right: boolean }[] {
  const two = [{ text: r.you || CHAT.quiet, right: true }, { text: r.slip, right: false }];
  return (r.they.length + at) % 2 ? two : two.reverse();
}
/** The line in pieces: [text, is it yours to swap?]. */
export const parts = (s: string) => s.split(/[{}]/).map((x, i) => [x, i % 2 === 1] as const).filter(([x]) => x);
export const spoken = (s: string) => s.replace(/[{}]/g, "");
/** (Somebody talks over you.) happens; it isn't said. */
export const isScene = (they: string) => they.startsWith("(");

/** You never sound like the person in front of you. */
export const yourVoice = (m: Moment): Voice => (m.face === "face-f3" ? "face-m2" : "face-f3");
/** One exchange, out loud: them in their own voice, then you. */
export const saidIn = (m: Moment, r: Moment["replies"][number]): { text: string; voice: Voice }[] => [
  ...(isScene(r.they) ? [] : [{ text: r.they, voice: m.face as Voice }]),
  ...(r.you ? [{ text: spoken(r.you), voice: yourVoice(m) }] : []),
];
/** What Coach reads aloud (tools/voice/clips.ts records the same). */
export const momentClips = (): { text: string; voice: Voice }[] => MOMENTS.flatMap((m) => [
  ...m.start.opts.map((o) => ({ text: spoken(o.say), voice: yourVoice(m) })),
  ...m.replies.flatMap((r) => saidIn(m, r)),
  ...(m.book ? [{ text: spoken(m.book), voice: yourVoice(m) }] : []),
]);

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const weekday = (day: number) => DAYS[new Date(day * 86_400_000).getUTCDay()];
export const dayName = (due: number, today: number) => (due === today ? "today" : due === today + 1 ? "tomorrow" : due === today - 1 ? "yesterday" : due < today ? `${today - due} days ago` : due - today < 7 ? weekday(due) : `in ${due - today} days`);
/** The days to choose from: today and the six after it. */
export const daysFrom = (today: number) => Array.from({ length: 7 }, (_, i) => [today + i, i === 0 ? "Today" : i === 1 ? "Tomorrow" : weekday(today + i)] as const);
