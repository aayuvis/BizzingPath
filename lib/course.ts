/** The two daily courses on Speak: thirty days, five minutes each, in one order. Days are counted, never days in a row. Pure. */
import { z } from "zod";
import usRaw from "@/data/culture/days.json";
import { DAYS, wordsOn, type Day, type Word } from "./accent/data";
import { known } from "./accent/plan";
import { CULTURE, type Saying } from "./culture";
import { SPEAK, type Fast, type Swap } from "./speak";

export * from "./course-log";
import type { CourseId } from "./course-log";

const UsDay = z.strictObject({ id: z.string(), title: z.string(), photo: z.string(), steps: z.array(z.string().regex(/^[fsbtn]:/)).length(8), use: z.string() });
export type UsDay = z.infer<typeof UsDay>;
export const US_DAYS = z.array(UsDay).parse(usRaw);

export type Step =
  | { k: "fast"; x: Fast } | { k: "saying"; x: Saying } | { k: "swap"; x: Swap }
  | { k: "talk"; x: (typeof CULTURE.talk)[number] } | { k: "number"; x: (typeof SPEAK.numbers)[number] };
/** "f:" fast talk, "s:" a saying, "b:" said better, "t:" small talk, "n:" a number. All of it lives in data/culture. */
export function stepOf(ref: string): Step {
  const id = ref.slice(2), find = <T extends { id: string }>(l: T[]) => { const x = l.find((y) => y.id === id); if (!x) throw new Error(`no ${ref}`); return x; };
  switch (ref[0]) {
    case "f": return { k: "fast", x: find(SPEAK.fast) };
    case "s": return { k: "saying", x: find(CULTURE.sayings) };
    case "b": return { k: "swap", x: find(SPEAK.swaps) };
    case "t": return { k: "talk", x: find(CULTURE.talk) };
    default: return { k: "number", x: find(SPEAK.numbers) };
  }
}
/** The one line of the day worth saying before tonight. */
export function lineOf(ref: string): string {
  const s = stepOf(ref);
  return s.k === "fast" ? s.x.say : s.k === "saying" ? s.x.line : s.k === "swap" ? s.x.here : s.k === "talk" ? s.x.you : s.x.say;
}

/** A session is five words: the ones not known yet first, in their order. */
export function wordsFor(day: Day, words: Parameters<typeof known>[0]): Word[] {
  const all = wordsOn(day.id);
  return [...all.filter((w) => !known(words, w.word)), ...all.filter((w) => known(words, w.word))].slice(0, 5);
}
export interface CourseDay { id: string; title: string; set?: string }
export const COURSES: Record<CourseId, { title: string; line: string; days: CourseDay[] }> = {
  accent: { title: "Pronounce better", line: "One sound a day. How you say it at home, how they say it here, and what your tongue has to do.", days: DAYS },
  americanisms: { title: "Speak like it’s from here", line: "Eight things a day you’ll hear at work. What they mean, and what to say back.", days: US_DAYS },
};
export const MINUTES = 5;
