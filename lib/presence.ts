/**
 * The Presence Map: where you started, where you are now. Pure.
 * Start is an ESTIMATE from onboarding taps, and the screen says so. Now only moves
 * on evidence: a lesson finished, its questions, a challenge logged done, a checkpoint
 * rated higher later. Time in the app moves nothing.
 */
import { AXES, ISSUES, type AxisId } from "./onboarding/config";
import type { Answers } from "./onboarding/placement";

export type Shape = Record<AxisId, number>;
export interface Evidence {
  learned: boolean;
  quiz: number; // 0–1
  applied: boolean;
  proved: boolean;
}

const clamp = (n: number) => Math.max(15, Math.min(75, n));

export function startShape(a: Answers): Shape {
  const out = {} as Shape;
  for (const ax of AXES) {
    const has = (id: string) => (ax.items as readonly string[]).includes(id);
    let s = 50;
    // an issue pulls down the skill of its first lesson, once
    for (const i of a.issues) if (has(ISSUES.find((x) => x.id === i)?.items[0] ?? "")) s -= 15;
    for (const [id, ok] of Object.entries(a.scenarios)) if (has(id)) s += ok ? 10 : -15;
    out[ax.id] = clamp(s);
  }
  return out;
}

export const itemScore = (e?: Evidence) => (e?.learned ? 0.4 + 0.1 * e.quiz + (e.applied ? 0.3 : 0) + (e.proved ? 0.2 : 0) : 0);

/**
 * How far a skill has come, 0–1. What counts is the lessons open to this person: up to Level 2
 * for contributors, everything for people who lead. A lesson beyond that still helps.
 */
export function axisShare(axItems: readonly string[], ev: Record<string, Evidence>, open: string[], top: number): number {
  const n = axItems.filter((id) => open.includes(id) && Number(id[0]) <= top).length;
  return Math.min(1, axItems.reduce((s, id) => s + itemScore(ev[id]), 0) / Math.max(1, n));
}
/** The highest level that counts for someone on this rung. */
export const topFor = (rung: number) => Math.max(2, rung);

export function nowShape(start: Shape, ev: Record<string, Evidence>, open: string[], top = 4): Shape {
  const out = {} as Shape;
  for (const ax of AXES) {
    const p = axisShare(ax.items, ev, open, top);
    out[ax.id] = Math.round(start[ax.id] + (100 - start[ax.id]) * p);
  }
  return out;
}

/** §6.6: a level is mastered when 80% of its items reach Apply. Levels 3–4 are jobs: lessons alone never put you there (cap). */
export function levelNow(startLevel: number, ev: Record<string, Evidence>, items: string[], cap = 2): number {
  let l = startLevel;
  while (l < cap) {
    const its = items.filter((id) => id.startsWith(`${l}.`));
    if (!its.length || its.filter((id) => ev[id]?.learned && ev[id]?.applied).length / its.length < 0.8) break;
    l++;
  }
  return l;
}
