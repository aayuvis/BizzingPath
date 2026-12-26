/**
 * The full check: an optional, detailed self-assessment (data/check/check.json). Pure.
 * Six skills, 26 sub-skills. Each has two statements about the last 30 days: what I do, and
 * what comes back from other people. The second one is harder to flatter, and the gap between
 * them is useful on its own.
 *
 * The rating is one rule everywhere: where you said you were, plus how far the evidence since
 * then has carried you towards 100 (lib/presence.ts). A new check replaces the "said" part and
 * the evidence starts counting again from that day, so nothing is counted twice.
 */
import data from "../data/check/check.json";
import { AXES, type AxisId } from "./onboarding/config";
import { lately, moved, type Answers } from "./skills";
import { axisShare, evidenceSince, nowShape, type Evidence, type Records, type Shape } from "./presence";

export interface Sub { axis: AxisId; id: string; label: string; items: string[]; do: { q: string }; back: { q: string; rev?: boolean } }
export const SUBS = data.subs as Sub[];
export const SCALE = data.scale;
export const NONE = data.none;
export const NOT_YET = -1;

/** "answer.do" → 0–4 on the scale as tapped, or -1 for "it hasn't come up". */
export type Taps = Record<string, number>;
export interface Check { at: number; a: Taps }
export interface CheckLog { v: 1; checks: Check[]; draft?: Taps; later?: number }
export const EMPTY_CHECK: CheckLog = { v: 1, checks: [] };

export interface Ask { key: string; sub: Sub; q: string; rev: boolean }
export const ASKS: Ask[] = SUBS.flatMap((sub) => [
  { key: `${sub.id}.do`, sub, q: sub.do.q, rev: false },
  { key: `${sub.id}.back`, sub, q: sub.back.q, rev: !!sub.back.rev },
]);

/** The screen you left at: the first statement without an answer. */
export const nextAsk = (t: Taps) => ASKS.findIndex((x) => t[x.key] === undefined);

const DAY = 86_400_000;
export const EVERY_MS = 30 * DAY;
export const FIX_MS = 7 * DAY;
const LATER_MS = 14 * DAY;
/** 30, 60 and 90 days on; after those, every 90. */
export function nextDue(log: CheckLog): number | null {
  const last = log.checks.at(-1);
  return last ? last.at + (log.checks.length <= 3 ? EVERY_MS : 3 * EVERY_MS) : null;
}
export const isDue = (log: CheckLog, now: number) => { const d = nextDue(log); return d !== null && now >= d; };
/** Today mentions it once it is due; "Not now" is quiet for two weeks. */
export const remind = (log: CheckLog, now: number) => isDue(log, now) && now - (log.later ?? 0) >= LATER_MS;
export const canFix = (log: CheckLog, now: number) => log.checks.length > 0 && now - log.checks.at(-1)!.at < FIX_MS;

/** A finished set of answers: a correction within the week replaces the last check and keeps its day; otherwise a new one. */
export function finish(log: CheckLog, a: Taps, now: number): CheckLog {
  const old = canFix(log, now) ? log.checks.at(-1)! : null;
  return { v: 1, checks: old ? [...log.checks.slice(0, -1), { at: old.at, a }] : [...log.checks, { at: now, a }] };
}

const points = (a: Taps, x: Ask): number | null => { const n = a[x.key]; return n === undefined || n < 0 ? null : (x.rev ? 4 - n : n) * 25; };
const mean = (n: number[]) => (n.length ? n.reduce((s, x) => s + x, 0) / n.length : null);
const real = (n: (number | null)[]) => n.filter((x): x is number => x !== null);

export interface Said { do: number | null; back: number | null; said: number | null }
export function saidOf(a: Taps): Record<string, Said> {
  return Object.fromEntries(SUBS.map((s, i) => {
    const d = points(a, ASKS[2 * i]), b = points(a, ASKS[2 * i + 1]);
    return [s.id, { do: d, back: b, said: mean(real([d, b])) }];
  }));
}

/** Too thin to lean on: the same tap almost every time, or half of it hasn't come up. */
export function rough(a: Taps): "same" | "thin" | null {
  const all = ASKS.map((x) => a[x.key]).filter((n) => n !== undefined);
  const said = all.filter((n) => n >= 0);
  if (said.length < ASKS.length / 2) return "thin";
  return Math.max(...SCALE.map((_, n) => said.filter((x) => x === n).length)) >= said.length * 0.9 ? "same" : null;
}

export interface SubRating extends Said { sub: Sub; first: number | null; now: number | null; /** what the evidence since the last check added */ up: number }
export interface Rating { start: Shape; now: Shape; subs: SubRating[] | null; measuredAt: number | null }

const FLAT = Object.fromEntries(AXES.map((a) => [a.id, 50])) as Shape;

/** The one rating. Without a check: the estimate from the start, moved by everything done. */
export function rate({ estimate, log, records, open, top, answers = {}, before }: { estimate: Shape | null; log: CheckLog; records: Records; open: string[]; top: number; /** the lesson cards answered, and the day to stop at */ answers?: Answers; before?: number }): Rating {
  const cards = lately(answers, before);
  const est = estimate ?? FLAT;
  const estNow = nowShape(est, evidenceSince(records, 0), open, top);
  const last = log.checks.at(-1);
  if (!last) return { start: est, now: withCards(estNow, cards), subs: null, measuredAt: null };
  const all = log.checks.map((c) => ({ said: saidOf(c.a), ev: evidenceSince(records, c.at) }));
  // "It hasn't come up" this time keeps the last answer there was, so a gap never looks like a move.
  const subs = SUBS.map((sub): SubRating => {
    const had = all.filter((c) => c.said[sub.id].said !== null);
    const c = had.at(-1);
    if (!c) return { sub, do: null, back: null, said: null, first: null, now: null, up: 0 };
    const s = c.said[sub.id];
    const up = (100 - s.said!) * axisShare(sub.items, c.ev, open, top);
    return { sub, ...s, first: had[0].said[sub.id].said, now: s.said! + up, up };
  });
  const axis = (id: AxisId, k: "first" | "now", none: number) => Math.round(mean(real(subs.filter((s) => s.sub.axis === id).map((s) => s[k]))) ?? none);
  const start = {} as Shape, now = {} as Shape;
  for (const ax of AXES) {
    start[ax.id] = axis(ax.id, "first", est[ax.id]);
    now[ax.id] = axis(ax.id, "now", estNow[ax.id]);
  }
  return { start, now: withCards(now, cards), subs, measuredAt: last.at };
}

const withCards = (s: Shape, cards: ReturnType<typeof lately>) => Object.fromEntries(AXES.map((a) => [a.id, Math.round(moved(s[a.id], cards[a.id]))])) as Shape;
export const overall = (s: Shape) => Math.round(AXES.reduce((n, a) => n + s[a.id], 0) / AXES.length);
const scored = (subs: SubRating[]) => subs.filter((s) => s.now !== null);
export const strongest = (subs: SubRating[], n = 3) => scored(subs).sort((a, b) => b.now! - a.now!).slice(0, n);
export const weakest = (subs: SubRating[], n = 3) => scored(subs).sort((a, b) => a.now! - b.now!).slice(0, n);
/** What you do and what comes back, 50 points or more apart (two steps on the scale). */
export const gapOf = (s: Said): "not-landing" | "better-than-you-think" | null =>
  s.do === null || s.back === null ? null : s.do - s.back >= 50 ? "not-landing" : s.back - s.do >= 50 ? "better-than-you-think" : null;

/** The lesson to do next for a sub-skill: the first unfinished one at your level or below, else the first unfinished. */
export function lessonFor(sub: Sub, ev: Record<string, Evidence>, open: string[], top: number): string | null {
  const left = sub.items.filter((id) => open.includes(id) && !ev[id]?.learned);
  return left.find((id) => Number(id[0]) <= top) ?? left[0] ?? null;
}
