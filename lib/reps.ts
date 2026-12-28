/**
 * Reps: the hard things done at work, this week. The one big number on Today. Pure.
 * Most are counted from questions the app already asks (how did the talk go, did you use the line);
 * the rest take two taps. Counted by the week, never in a row, never against anyone else. Doing it counts, not how it went.
 */
import { z } from "zod";
import raw from "@/data/reps.json";
import { momentOf, type Entry } from "@/lib/coach/moments";
import type { Interview } from "@/lib/interview";
import type { Challenge } from "@/lib/lesson/state";
import type { Loop } from "@/lib/skills";
import { dayNumber } from "@/lib/today";

const t = z.string().min(2);
export const REPS = z.strictObject({ what: t, counts: t, zero: t, ask: t, kinds: z.array(z.strictObject({ id: t, label: t })).length(8) }).parse(raw);
export const WEEK_GOAL = 3;
/** Tapped by hand: the day, and which kind. */
export interface Tap { day: number; k: string }
export interface Rep { day: number; what: string; /** its place among the hand-tapped ones, so it can be taken back */ tap?: number }
export interface Sources { taps: Tap[]; moments: Entry[]; loop: Loop; challenges: Record<string, Challenge>; interview: Interview | null }

/** Newest first. */
export function repsOf(s: Sources): Rep[] {
  return [
    ...s.taps.map((x, i) => ({ day: x.day, what: REPS.kinds.find((k) => k.id === x.k)?.label ?? "A hard thing", tap: i })),
    ...s.moments.filter((e) => e.how).map((e) => ({ day: e.due ?? e.at, what: momentOf(e.id)?.name ?? "A hard talk" })),
    ...s.loop.moves.filter((m) => m.said === "did").map((m) => ({ day: m.day, what: m.text })),
    ...Object.values(s.challenges).filter((c) => c.outcome === "done" && c.outcomeAt).map((c) => ({ day: dayNumber(c.outcomeAt!), what: "Did what the lesson asked" })),
    ...(s.interview?.past ?? []).map((day) => ({ day, what: "Did an interview" })),
  ].sort((a, b) => b.day - a.day);
}
/** The Monday a day belongs to. Day 0 was a Thursday. */
export const mondayOf = (day: number) => day - ((day + 3) % 7);
export const inWeek = (reps: Rep[], monday: number) => reps.filter((r) => r.day >= monday && r.day < monday + 7).length;
/** The last `n` weeks, oldest first; this one is the last. */
export const weeks = (reps: Rep[], today: number, n = 8) => Array.from({ length: n }, (_, i) => { const at = mondayOf(today) - 7 * (n - 1 - i); return { at, n: inWeek(reps, at) }; });
