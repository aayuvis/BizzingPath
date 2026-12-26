/**
 * The six skill numbers, measured quietly: the answers to the lesson cards inside Swipe move them,
 * up or down. Pure. Nothing is asked twice to score someone, and nothing here is about time spent.
 *
 * An answer counts once. The same card counts again only two weeks later, when getting it right
 * means it was remembered. The last twenty per skill are used, so the number says "lately".
 */
import type { Card, Pool } from "./feed";
import { AXES, type AxisId } from "./onboarding/config";
import type { Shape } from "./presence";

/** card id → the day it was answered, and 1 right or 0 missed */
export type Answers = Record<string, [day: number, right: 0 | 1]>;
/** Answers a skill needs before its number is more than a first guess. */
export const NEED = 4;
/** Days to come before the two of you know each other. Counted, never in a row. */
export const GOAL = 21;
export const LATELY = 20;
export const AGAIN_AFTER = 14;

/** The lesson behind a card, if the card tests one: "quiz:IN-L1-1.4-q2" → "1.4". */
export const lessonItem = (id: string) => /^(?:pair|quiz|talk):[A-Z]+-L\d-(\d+\.\d+)(?![\d.])/.exec(id)?.[1] ?? null;
const lineItem = (id: string) => /^line:[A-Z]+-L\d-(\d+\.\d+)(?![\d.])/.exec(id)?.[1] ?? null;
export const axisOf = (item: string | null): AxisId | null => (item ? AXES.find((a) => (a.items as readonly string[]).includes(item))?.id ?? null : null);

export function answer(log: Answers, day: number, id: string, right: 0 | 1): Answers {
  if (!axisOf(lessonItem(id)) || (log[id] && day - log[id][0] < AGAIN_AFTER)) return log;
  return { ...log, [id]: [day, right] };
}

/** What each skill has had lately; `before` leaves out that day and everything after it. */
export function lately(log: Answers, before = Infinity): Record<AxisId, (0 | 1)[]> {
  const out = Object.fromEntries(AXES.map((a) => [a.id, []])) as unknown as Record<AxisId, (0 | 1)[]>;
  for (const [id, [day, right]] of Object.entries(log).sort((a, b) => b[1][0] - a[1][0])) {
    const ax = axisOf(lessonItem(id));
    if (ax && day < before && out[ax].length < LATELY) out[ax].push(right);
  }
  return out;
}

/** Four answers move a number a little, twenty move it half the way to what they say. */
export function moved(base: number, answers: (0 | 1)[]): number {
  const n = answers.length;
  if (n < NEED) return base;
  const said = (100 * answers.filter(Boolean).length) / n;
  return base + ((said - base) * n) / (n + LATELY);
}

// ── two taps after the cards ─────────────────────────────────
export type Said = "did" | "not-yet" | "no-chance" | "skip";
export interface Move { day: number; id: string; text: string; said?: Said }
/** `feel`: +1 too easy, 0 just right, -1 too hard, null skipped; by day. */
export interface Loop { moves: Move[]; feel: Record<string, 1 | 0 | -1 | null>; cal?: 1 }
export const NO_LOOP: Loop = { moves: [], feel: {} };

/** The line they said they would use, on the last day they played. Older ones are let go. */
export function moveToAsk(l: Loop, day: number): Move | null {
  const m = l.moves.filter((x) => x.day < day).at(-1);
  return m && !m.said && day - m.day <= 14 ? m : null;
}
export const takeMove = (l: Loop, m: Move): Loop => ({ ...l, moves: [...l.moves.filter((x) => x.day !== m.day), m] });
export const sayMove = (l: Loop, day: number, said: Said): Loop => ({ ...l, moves: l.moves.map((m) => (m.day === day ? { ...m, said } : m)) });
export const wins = (l: Loop) => l.moves.filter((m) => m.said === "did").reverse();

/** The height of the lesson cards today: where they are on the ladder, and what they have said since. Today's tap is for tomorrow. */
export function heightOf(rung: number, feel: Loop["feel"], day: number): number {
  return Object.keys(feel).map(Number).filter((d) => d < day).sort((a, b) => a - b).reduce((h, d) => Math.max(0, Math.min(4, h + (feel[d] ?? 0))), rung);
}

/** Which card goes next: a question about the skill with the fewest answers, near their height; the line of the day, for the lowest skill. */
export function steer(log: Answers, now: Shape, height: number): (slot: Pool, free: Card[]) => Card | undefined {
  const had = Object.fromEntries(Object.entries(lately(log)).map(([k, v]) => [k, v.length])) as Record<AxisId, number>;
  const least = (cards: Card[], score: (c: Card) => number) => cards.reduce<[Card | undefined, number]>((best, c) => { const s = score(c); return s < best[1] ? [c, s] : best; }, [undefined, Infinity])[0];
  return (slot, free) => {
    if (slot === "line") return least(free, (c) => { const ax = axisOf(lineItem(c.id)); return ax ? now[ax] : 101; });
    if (slot !== "pair" && slot !== "quiz") return free[0];
    const c = least(free, (x) => { const item = lessonItem(x.id), ax = axisOf(item); return ax ? had[ax] * 10 + Math.abs(Number(item![0]) - height) : 1e6; });
    const ax = c && axisOf(lessonItem(c.id));
    if (ax) had[ax]++;
    return c;
  };
}
