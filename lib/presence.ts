/**
 * The Presence Map: where you started, where you are now. Pure.
 * Start is an ESTIMATE from onboarding taps, and the screen says so. Now only moves
 * on evidence: a lesson finished, its questions, and, a little, its videos seen to the end. Time in the app moves nothing.
 * The full check (lib/check.ts) replaces the estimate and uses the same evidence from that day on.
 */
import { AXES, ISSUES, type AxisId } from "./onboarding/config";
import type { Answers } from "./onboarding/placement";
import LINKS from "../data/watch/links.json";
import { isJourney, JOURNEYS } from "./journeys";

export type Shape = Record<AxisId, number>;
export interface Evidence {
  learned: boolean;
  quiz: number; // 0–1
  applied: boolean;
  proved: boolean;
  /** videos about it seen to the end */
  seen?: number;
  /** a film's line, used at work */
  used?: boolean;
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

/**
 * Finishing a lesson is half; its questions are the other half. Watching alone never passes a fifth.
 * Only what the app saw for itself: "I did it at work" is a tap nobody can check, so it moves no score (the owner, 28 Dec 2026).
 */
export const itemScore = (e?: Evidence) => (e ? Math.min(1, (e.learned ? 0.5 + 0.5 * e.quiz : 0) + Math.min(0.2, 0.1 * (e.seen ?? 0))) : 0);

/** What the device remembers of the work done, with the day of each. */
export interface Records {
  lessons: Record<string, { completedAt?: number; quizRight?: number; quizTotal?: number }>;
  challenges: Record<string, { outcome?: string; outcomeAt?: number }>;
  checks: Record<string, { rating: number; of: number; askedAt: number; first?: number }>;
  /** films seen, whenever; `used` has the days */
  watched: string[];
  used: Record<string, { at: number; said?: string }>;
  toons: Record<string, number>;
}
const itemOf = (packId: string) => packId.split("-")[2];

/** The same records as they stood at a moment, so a screen can say what has moved since. */
export function recordsBefore(r: Records, t: number): Records {
  const keep = <T,>(o: Record<string, T>, at: (x: T) => number | undefined) => Object.fromEntries(Object.entries(o).filter(([, x]) => (at(x) ?? 0) < t));
  return {
    lessons: keep(r.lessons, (l) => l.completedAt), challenges: keep(r.challenges, (c) => c.outcomeAt), checks: keep(r.checks, (c) => c.askedAt),
    watched: r.watched.filter((id) => (r.used[id]?.at ?? 0) < t), used: keep(r.used, (u) => u.at), toons: keep(r.toons, (x) => x),
  };
}

/** Evidence per framework item, whatever lens it was learned in; only what happened after `since`. */
export function evidenceSince(r: Records, since: number): Record<string, Evidence> {
  const ev: Record<string, Evidence> = {};
  const at = (id: string) => (ev[id] ??= { learned: false, quiz: 0, applied: false, proved: false });
  const after = (t: number | undefined) => since === 0 || (t ?? 0) > since;
  for (const [id, l] of Object.entries(r.lessons))
    if (l.completedAt && after(l.completedAt)) {
      const e = at(itemOf(id));
      e.learned = true;
      e.quiz = Math.max(e.quiz, l.quizTotal ? (l.quizRight ?? 0) / l.quizTotal : 0);
    }
  for (const [id, c] of Object.entries(r.challenges)) if (c.outcome === "done" && after(c.outcomeAt)) at(itemOf(id)).applied = true;
  // Rated higher the second time, or at the top both times: someone who starts at the top can prove it too.
  for (const [id, c] of Object.entries(r.checks)) if (c.first !== undefined && (c.rating > c.first || c.rating === c.of - 1) && after(c.askedAt)) at(itemOf(id)).proved = true;
  const links = LINKS as Record<string, string[]>;
  const watched = [...r.watched.filter((id) => after(r.used[id]?.at)), ...Object.keys(r.toons).filter((id) => after(r.toons[id]))];
  for (const id of new Set(watched)) for (const item of links[id] ?? []) { const e = at(item); e.seen = (e.seen ?? 0) + 1; }
  // A journey lesson adds to the skills it builds, as much as a video does; used at work, as much as a film's line.
  for (const item of Object.keys(ev).filter(isJourney))
    for (const b of JOURNEYS.builds[item] ?? []) {
      const e = at(b);
      if (ev[item].learned) e.seen = (e.seen ?? 0) + 1;
      if (ev[item].applied) e.used = true;
    }
  for (const [id, u] of Object.entries(r.used)) if (u.said === "used" && after(u.at)) for (const item of links[id] ?? []) at(item).used = true;
  return ev;
}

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
