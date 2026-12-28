/** The interview plan: a real day, five steps on the days left before it, and what comes after. The words are in data/interview/plan.json. Pure. */
import { z } from "zod";
import raw from "@/data/interview/plan.json";
import { momentOf } from "@/lib/coach/moments";
import type { Voice } from "@/lib/speech/clips";

const t = z.string().min(2), ai = z.strictObject({ line: t, prompt: t });
export const STEP_IDS = ["ad", "stories", "aloud", "push", "day"] as const;
export type StepId = (typeof STEP_IDS)[number];
const Schema = z.strictObject({
  title: t, promise: t, ask: t, none: t,
  steps: z.array(z.strictObject({ id: z.enum(STEP_IDS), title: t, min: z.number(), line: t })).length(5),
  ad: z.strictObject({ do: z.array(t).min(3), ai, note: t }),
  stories: z.strictObject({
    intro: t, parts: z.array(z.strictObject({ label: t, hint: t })).length(4),
    list: z.array(z.strictObject({ id: t, title: t, for: t, eg: z.array(t).length(4) })).length(3),
    checks: z.strictObject({ empty: t, we: t, weOk: t, number: t, numberOk: t, setup: t, setupOk: t, long: t, longOk: t }), ai,
  }),
  aloud: z.strictObject({
    intro: t, mic: t, off: t, quiet: t, short: t, good: t, long: t, checks: z.array(t).length(3),
    /** `max`: seconds. `real` is what they're asking; `often`, what many of us do; `shape`, how a good answer goes. */
    questions: z.array(z.strictObject({ id: t, face: t, ask: t, max: z.number(), real: t, often: t, shape: z.array(t).length(3) })).length(5),
  }),
  push: z.strictObject({ intro: t, right: z.array(t).length(3), instead: t, done: t }),
  day: z.strictObject({ bring: z.array(t).length(3), ask: z.array(t).length(2), avoid: z.array(t).length(3), first: t, leave: t }),
  after: z.strictObject({ how: t, well: t, mixed: t, thanks: t, note: t, fix: t, hear: t, unsaid: t, wait: t, wrote: t, nudge: t, nudgeNote: t, last: t, next: t, offer: t, no: t }),
});
export const PLAN = Schema.parse(raw);
export const QUESTIONS = PLAN.aloud.questions;
/** The pushing back is the coach's own (data/coach/moments.json): one set of words, two doors. */
export const PUSH = momentOf("interview")!;

/** Kept on this device: days, taps and seconds. Never a recording, never a word typed (the stories live in bp_tools). */
export interface Said { first: number; last: number; n: number }
export interface Interview {
  due: number | null; done: StepId[]; said: Record<string, Said>;
  /** the days of the ones that happened, this one included */ past?: number[];
  how?: "well" | "mixed"; hear?: number; nudged?: number; end?: "next" | "offer" | "no";
}
export const fresh = (due: number | null, was?: Interview | null): Interview => ({ due, done: was?.done.includes("stories") ? ["stories"] : [], said: was?.said ?? {}, past: was?.past ?? [] });
/** It happened, so it is a rep, however it went. */
export const went = (p: Interview, how: "well" | "mixed", today: number): Interview => ({ ...p, how, past: [...(p.past ?? []), p.due ?? today].slice(-40) });

export type Phase = "prep" | "how" | "thanks" | "wait" | "heard" | "end";
export function phaseOf(p: Interview, today: number): Phase {
  if (p.end) return "end";
  if (p.hear !== undefined) return today >= p.hear ? "heard" : "wait";
  if (p.how) return "thanks";
  return p.due !== null && today > p.due ? "how" : "prep";
}

/** Is it worth a place on Today: this week, or waiting for an answer. */
export const presses = (p: Interview, today: number) => { const ph = phaseOf(p, today); return ph === "prep" ? p.due !== null && p.due - today < 7 : ph !== "wait" && ph !== "end"; };

/** The steps still to do, spread over the days still left: a missed evening is not a debt. All but the last are done the night before. */
export function daysOf(p: Pick<Interview, "due" | "done">, today: number): Partial<Record<StepId, number>> {
  if (p.due === null) return {};
  const left = STEP_IDS.filter((s) => s !== "day" && !p.done.includes(s)), n = Math.max(0, p.due - today);
  return { ...Object.fromEntries(left.map((s, i) => [s, today + Math.floor((i * n) / left.length)])), ...(p.done.includes("day") ? {} : { day: p.due }) };
}
export const nextStep = (p: Interview): StepId | undefined => STEP_IDS.find((s) => !p.done.includes(s));
export const finish = (p: Interview, s: StepId): Interview => (p.done.includes(s) ? p : { ...p, done: [...p.done, s] });
export const saidIt = (p: Interview, q: string, seconds: number): Interview => {
  const was = p.said[q];
  return { ...p, said: { ...p.said, [q]: { first: was?.first ?? seconds, last: seconds, n: (was?.n ?? 0) + 1 } } };
};
/** They named a day: ask the day after it. They didn't: a week. */
export const listenFrom = (today: number, named: number | null) => (named === null ? today + 7 : named + 1);
export const nudge = (p: Interview, today: number): Interview => ({ ...p, nudged: (p.nudged ?? 0) + 1, hear: today + 7 });

export const lengthOf = (seconds: number, max: number): "short" | "good" | "long" => (seconds < 25 ? "short" : seconds <= max + 10 ? "good" : "long");
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;

const words = (s: string) => s.match(/[\p{L}\p{N}’'$%.,]*[\p{L}\p{N}]+[\p{L}\p{N}’'%]*/gu) ?? [];
const NUMBER = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred|thousand|million|half|twice|double|doubled|zero|third|quarter)\b/i;
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
export const secondsOf = (parts: string[]) => Math.round((words(parts.join(" ")).length / 130) * 60);
/** What a rule can see in a story. It reads for shape, never for quality, and never leaves the page. */
export function lookAt(parts: string[]): { ok: boolean; text: string }[] {
  const c = PLAN.stories.checks, [s = "", k = "", a = "", r = ""] = parts;
  if (!a.trim() || !r.trim()) return [{ ok: false, text: c.empty }];
  const we = count(a, /\b(we|our|us)\b/gi), i = count(a, /\b(I|my)\b/g), secs = secondsOf(parts);
  const setup = words(`${s} ${k}`).length > words(a).length + 12;
  return [
    we > i ? { ok: false, text: c.we } : { ok: true, text: c.weOk },
    NUMBER.test(r) ? { ok: true, text: c.numberOk } : { ok: false, text: c.number },
    setup ? { ok: false, text: c.setup } : { ok: true, text: c.setupOk },
    { ok: secs <= 90, text: (secs <= 90 ? c.longOk : c.long).replace("{s}", String(secs)) },
  ];
}
export const interviewClips = (): { text: string; voice: Voice }[] => QUESTIONS.map((q) => ({ text: q.ask, voice: q.face as Voice }));
