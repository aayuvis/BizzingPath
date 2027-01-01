"use client";
/**
 * Everything the app remembers, on this device (until accounts). Each key mirrors a
 * §8 table so the cloud release can upload it as is:
 *   bp_lessons     lesson_progress + quiz_answers
 *   bp_phrases     phrases_saved          bp_challenges  challenges
 *   bp_checkpoints checkpoints            bp_drills      daily drills on Today
 *   bp_hooks       the hook answer        bp_activity    active seconds per day
 *   bp_profile     profiles (onboarding taps, start shape, plan)
 *   bp_skip        "find my start" was skipped
 *   bp_answers     right or missed, per lesson card: what the six skill numbers are made of
 *   bp_loop        the line they took each day, whether it was used, and how hard the cards felt (taps)
 *   bp_heard       lessons played in drive mode
 *   bp_feed        Your 4 minutes: card ids dealt, right or missed (bp_daily: the game it replaced)
 *   bp_ref, bp_speak, bp_clips, bp_replies   the same, for the rounds inside Speak, Watch and Coach
 *   bp_moments     Coach: which moment is coming, the taps, the day to ask, how it went (never a word typed)
 *   bp_interview   the interview plan: the day, steps done, seconds spoken, how it went (never a recording or a word typed)
 *   bp_next        what they told us is coming at work, and by when (taps)
 *   bp_taps        Coach: which situations they opened, how often, and the last day
 *   bp_jobs        finding the job (lib/jobs.ts): which steps are done. The job and the area they type are never kept
 *   bp_reps        not used any more (taps nobody could check); still listed so clearing the device clears it
 *   bp_watched     films seen to the end
 *   bp_used        films seen: when, and whether the line was used at work (a tap)
 *   bp_toons       the short funny ones seen to the end, and when
 *   bp_check       the full check: taps on a scale, per check, and one half done
 *   bp_course      the two daily courses: which days are done, and when
 *   bp_style       "Your work style": which side was tapped, by question id
 *   bp_laws        the 24 Laws: the place in each, which are finished, and "can you do it?" (never a word typed)
 *   bp_accent      accent coach: words said well, ear-drill bests (never a recording)
 *   bp_coach       rehearsal coach: the pilot code, if turned on (never a recording, transcript or score)
 *   bp_dress       Dress Sharp: the best "Read the room" score
 *   bp_ring        the last day something was finished: the lesson half of the ring on Today
 *   bp_plan        the Library (lib/plan.ts): the program that is on, the one thing first, the list for later
 *   bp_journeys    before the Library: the journeys someone added. Still read when there is no bp_plan
 *   bp_tools       what someone typed into a tool. Their own notes: on this device only, never in the
 *                  code that moves progress to another one, and never for the "hard days" tools.
 * plus bp_lens and bp_at (lib/store.ts). No other free text is ever stored.
 */
import type { Next } from "../coach/next";
import type { Taps } from "../coach/likely";
import { count } from "@/lib/count";
import { useMemo, useSyncExternalStore } from "react";
import { EMPTY, type AccentLog } from "../accent/plan";
import { NO_LAWS, type LawsLog } from "../laws";
import { NO_STYLE, type StyleLog } from "../style-log";
import { finishDay, NO_COURSE, type CourseId, type CourseLog } from "../course-log";
import { EMPTY_FEED, ROUND, type FeedLog } from "../feed";
import type { Entry } from "../coach/moments";
import type { HuntLog } from "@/lib/jobs";
import type { Interview } from "../interview";
import { drop, fromJourneys, NO_PLAN, type Plan } from "../plan";
import { answer, NO_LOOP, type Answers, type Loop } from "../skills";
import { dayNumber } from "../today";
import { EMPTY_CHECK, type CheckLog } from "../check";

const EVT = "bp-store";
export const KEYS = ["bp_lens", "bp_at", "bp_lessons", "bp_phrases", "bp_challenges", "bp_checkpoints", "bp_drills", "bp_hooks", "bp_activity", "bp_profile", "bp_skip", "bp_heard", "bp_daily", "bp_feed", "bp_ref", "bp_speak", "bp_clips", "bp_replies", "bp_answers", "bp_loop", "bp_moments", "bp_watched", "bp_used", "bp_toons", "bp_check", "bp_accent", "bp_coach", "bp_dress", "bp_journeys", "bp_interview", "bp_reps", "bp_jobs", "bp_plan", "bp_ring", "bp_course", "bp_style", "bp_laws", "bp_next", "bp_taps"] as const;

const raw = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const read = <T,>(k: string, d: T): T => {
  const v = raw(k);
  if (!v) return d;
  try {
    return JSON.parse(v) as T;
  } catch {
    return d;
  }
};
const write = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
  window.dispatchEvent(new Event(EVT));
};
export function subscribeStore(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Subscribe to one key; parsed once per change (snapshots compare by the raw string). */
const parsed = new Map<string, { raw: string | null; v: unknown }>();
export function useKey<T>(k: string, d: T): T | null {
  return useSyncExternalStore(
    subscribeStore,
    () => {
      const r = raw(k);
      const hit = parsed.get(k);
      if (hit && hit.raw === r) return hit.v as T;
      const v = r ? (() => { try { return JSON.parse(r) as T; } catch { return d; } })() : d;
      parsed.set(k, { raw: r, v });
      return v;
    },
    () => null,
  );
}

/** An older plan, rebuilt: a lesson not begun gives way to the new plan's first one. */
export function keepUpgrade(profile: unknown) {
  const at = read<{ cardsDone?: number; quizDone?: number } | null>("bp_at", null);
  if (at && !at.cardsDone && !at.quizDone)
    try {
      localStorage.removeItem("bp_at");
    } catch {}
  write("bp_profile", profile);
}

// ── lessons ──────────────────────────────────────────────────
export interface LessonProgress {
  step: number;
  steps: number;
  answers: Record<string, number>; // quiz item id → chosen index; "pair0" → 1 when the line that lands was picked
  revealed?: number; // compare rows revealed
  beats?: number; // story beats shown
  order?: 2 | 3; // saved in the order of lib/lesson/steps.ts (3: with "See it happen")
  done?: boolean;
  completedAt?: number;
  quizRight?: number;
  quizTotal?: number;
}
export type Lessons = Record<string, LessonProgress>;
export const getLesson = (id: string): LessonProgress | null => read<Lessons>("bp_lessons", {})[id] ?? null;
export function setLesson(id: string, p: LessonProgress) {
  if (p.completedAt && p.completedAt !== getLesson(id)?.completedAt) finished(itemOf(id));
  write("bp_lessons", { ...read<Lessons>("bp_lessons", {}), [id]: p });
}

/** Finished some other way (coffee breaks that covered every card and question). */
export function markLearned(id: string, quizRight: number, quizTotal: number) {
  const cur = getLesson(id);
  if (cur?.completedAt) return;
  setLesson(id, { ...(cur ?? { step: 0, steps: 0, answers: {} }), done: true, completedAt: Date.now(), quizRight, quizTotal });
}
export const itemOf = (packId: string) => packId.split("-")[2];

// ── drive mode ───────────────────────────────────────────────
/** Rehearsal coach: the pilot code turns it on; an empty one turns it off. */
export const saveCoach = (code: string) => write("bp_coach", code);
/** Accent coach. */
export const saveAccent = (f: (l: AccentLog) => AccentLog) => write("bp_accent", f(read<AccentLog>("bp_accent", EMPTY)));
/** The daily courses (lib/course.ts): a finished day also closes today's ring. */
export const saveDay = (c: CourseId, id: string, today: number) => { count(["done", `${c}:${id}`]); ringToday(); write("bp_course", finishDay(read<CourseLog>("bp_course", NO_COURSE), c, id, today)); };
/** Your work style (lib/style.ts): taps only. Whoever they read is never kept. */
export const saveStyle = (f: (l: StyleLog) => StyleLog) => write("bp_style", f(read<StyleLog>("bp_style", NO_STYLE)));
/** The 24 Laws (lib/laws.ts). */
export const saveLaws = (f: (l: LawsLog) => LawsLog) => { const was = read<LawsLog>("bp_laws", NO_LAWS), now = f(was); if (now === was) return; for (const id of now.done) if (!was.done.includes(id)) { count(["done", `law:${id}`]); ringToday(); } write("bp_laws", now); };
/** Dress Sharp: only the best score is kept. */
export const saveDress = (score: number) => write("bp_dress", Math.max(score, read<number>("bp_dress", 0)));
export const markWatched = (id: string) => {
  finished(`v:${id}`);
  write("bp_watched", [...new Set([...read<string[]>("bp_watched", []), id])]);
  const used = read<UsedLog>("bp_used", {});
  if (!used[id]) write("bp_used", { ...used, [id]: { at: Date.now() } });
};
export const markToon = (id: string) => { finished(`v:${id}`); const all = read<Record<string, number>>("bp_toons", {}); if (!all[id]) write("bp_toons", { ...all, [id]: Date.now() }); };
/** Coach, the talks (lib/coach/moments.ts): taps and days only. */
export const saveMoments = (f: (l: Entry[]) => Entry[]) => write("bp_moments", f(read<Entry[]>("bp_moments", [])));
/** What is coming at work, and by when (lib/coach/next.ts). */
export const saveNext = (l: Next[]) => write("bp_next", l);
/** One situation opened in Coach: it moves up, and what is like it. Counted without knowing who. */
export const tapped = (at: string, today: number) => { const all = read<Taps>("bp_taps", {}); count(["open", `ask:${at.replace("/", "-")}`]); write("bp_taps", { ...all, [at]: { n: Math.min(9, (all[at]?.n ?? 0) + 1), day: today } }); };
/** The interview plan (lib/interview.ts); null puts it away. */
export const saveInterview = (f: (p: Interview | null) => Interview | null) => { const was = read<Interview | null>("bp_interview", null), now = f(was); if ((now?.done.length ?? 0) > (was?.done.length ?? 0)) { count(["done", `interview:${now!.done.find((x) => !was?.done.includes(x))}`]); ringToday(); } write("bp_interview", now); };
export const saveHunt = (f: (l: HuntLog) => HuntLog) => { const was = read<HuntLog>("bp_jobs", []), now = f(was); if (now.length > was.length) { count(["done", `jobs:${now.find((x) => !was.includes(x))}`]); ringToday(); } write("bp_jobs", now); };
/** The full check (lib/check.ts). */
export const saveCheck = (f: (l: CheckLog) => CheckLog) => write("bp_check", f(read<CheckLog>("bp_check", EMPTY_CHECK)));
/** Films seen, and when. `said`: an earlier version asked whether the line was used; those answers still count. */
export interface Used { at: number; said?: "used" | "not-yet" | "no"; asked?: number }
export type UsedLog = Record<string, Used>;
export const markHeard = (ids: string[]) => write("bp_heard", [...new Set([...read<string[]>("bp_heard", []), ...ids])]);

export const skipStart = () => write("bp_skip", 1);

// ── Your 4 minutes ───────────────────────────────────────────
/** `bp_feed`: Swipe. the others: the rounds inside a tab. */
export type FeedKey = "bp_feed" | "bp_ref" | "bp_speak" | "bp_clips" | "bp_replies";
export const saveFeed = (f: (l: FeedLog) => FeedLog, key: FeedKey = "bp_feed") => {
  const was = read<FeedLog>(key, EMPTY_FEED), now = f(was);
  if (now !== was) write(key, now);
  for (const [d, x] of Object.entries(now.days)) if (x.at >= ROUND && (was.days[Number(d)]?.at ?? 0) < ROUND) count(["done", `cards:${key.slice(3)}`]);
};

/** A lesson card answered, wherever it was dealt. */
export const saveAnswer = (day: number, id: string, right: 0 | 1) => {
  const was = read<Answers>("bp_answers", {}), now = answer(was, day, id, right);
  if (now !== was) write("bp_answers", now);
};
export const saveLoop = (f: (l: Loop) => Loop) => write("bp_loop", f(read<Loop>("bp_loop", NO_LOOP)));

// ── hook answers ─────────────────────────────────────────────
export const getHook = (packId: string): string | null => read<Record<string, string>>("bp_hooks", {})[packId] ?? null;
export const setHook = (packId: string, choice: string) => write("bp_hooks", { ...read<Record<string, string>>("bp_hooks", {}), [packId]: choice });

// ── My Phrases ───────────────────────────────────────────────
export interface SavedPhrase {
  text: string;
  packId: string;
}
export function togglePhrase(p: SavedPhrase) {
  const all = read<SavedPhrase[]>("bp_phrases", []);
  const i = all.findIndex((x) => x.text === p.text && x.packId === p.packId);
  write("bp_phrases", i >= 0 ? all.filter((_, j) => j !== i) : [...all, p]);
}

// ── daily drills: on Today for the next 5 days ───────────────
export interface DrillSet {
  packId: string;
  from: number; // day number
}
export function addDrills(packId: string, day: number) {
  const all = read<DrillSet[]>("bp_drills", []).filter((d) => d.packId !== packId);
  write("bp_drills", [...all, { packId, from: day }]);
}
export const DRILL_DAYS = 5;

// ── challenges and checkpoints ───────────────────────────────
export interface Challenge {
  committedAt: number;
  outcome?: "done" | "not-yet";
  outcomeAt?: number;
}
export const commitChallenge = (packId: string, now: number) =>
  write("bp_challenges", { ...read<Record<string, Challenge>>("bp_challenges", {}), [packId]: { committedAt: now } });
/** The lesson challenge to ask about today, if any: committed on another day, this month, and not asked in the last three days. One question a day. */
export function challengeToAsk(all: Record<string, Challenge>, day: number): string | null {
  const due = Object.entries(all).filter(([, c]) => { const n = dayNumber(c.committedAt); return c.outcome !== "done" && n < day && day - n <= 30 && (!c.outcomeAt || day - dayNumber(c.outcomeAt) >= 3); });
  return due.sort((a, b) => a[1].committedAt - b[1].committedAt)[0]?.[0] ?? null;
}
export const askedToday = (all: Record<string, Challenge>, day: number) => Object.values(all).some((c) => c.outcomeAt && dayNumber(c.outcomeAt) === day);
export function challengeOutcome(packId: string, outcome: Challenge["outcome"], now: number) {
  const all = read<Record<string, Challenge>>("bp_challenges", {});
  if (all[packId]) write("bp_challenges", { ...all, [packId]: { ...all[packId], outcome, outcomeAt: now } });
}

export interface CheckpointRating {
  rating: number; // index into the scale
  of: number;
  askedAt: number;
  reAskAt: number; // 30 days later (§6.4)
  first?: number; // the first rating, kept when it is asked again
}
export const RE_ASK_MS = 30 * 86_400_000;
export function rateCheckpoint(packId: string, rating: number, of: number, now: number) {
  const all = read<Record<string, CheckpointRating>>("bp_checkpoints", {});
  const old = all[packId];
  // Changing your mind before the 30 days are up replaces the first rating; after, it is the re-ask.
  const again = old && (old.first !== undefined || now >= old.reAskAt);
  write("bp_checkpoints", { ...all, [packId]: { rating, of, askedAt: now, reAskAt: now + RE_ASK_MS, ...(again ? { first: old.first ?? old.rating } : {}) } });
}

// ── activity: active seconds per day (no streaks, ever) ──────
export function addActive(day: number, seconds: number) {
  const all = read<Record<string, number>>("bp_activity", {});
  // keep a year at most
  const keep = Object.fromEntries(Object.entries(all).filter(([d]) => Number(d) > day - 366));
  write("bp_activity", { ...keep, [day]: (keep[day] ?? 0) + seconds });
}

// ── moving to another device ─────────────────────────────────
/** Everything above as a URL-safe code. Contains lesson state only — nothing typed by the user. */
export function exportCode(): string {
  const data: Record<string, string> = {};
  for (const k of KEYS) {
    const v = raw(k);
    if (v) data[k] = v;
  }
  const bytes = new TextEncoder().encode(JSON.stringify({ v: 1, data }));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// ── journeys and tools ───────────────────────────────────────
const plan = (): Plan => read<Plan | null>("bp_plan", null) ?? fromJourneys(read<string[]>("bp_journeys", []));
export const savePlan = (f: (p: Plan) => Plan) => { const was = plan(), now = f(was); if (now !== was) write("bp_plan", now); };
/** A single thing done leaves the list by itself. */
function finished(ref: string) { count(["done", ref]); savePlan((p) => drop(p, ref)); ringToday(); }
const ringToday = () => write("bp_ring", dayNumber());
/** Null until the device is read. */
export function usePlan(): Plan | null {
  const p = useKey<Plan | false>("bp_plan", false), old = useKey<string[]>("bp_journeys", []);
  return useMemo(() => (p === null || !old ? null : p || (old.length ? fromJourneys(old) : NO_PLAN)), [p, old]);
}
export interface ToolNotes {
  f?: string[];
  log?: { at: number; t: string }[];
  /** the week in three piles: p is the pile, `go` once the sorting has begun, `last` the one just placed */
  piles?: { items: { t: string; p?: 0 | 1 | 2 }[]; go?: boolean; last?: string; from?: string; to?: string };
}
export const saveTool = (id: string, f: (n: ToolNotes) => ToolNotes) => {
  const all = read<Record<string, ToolNotes>>("bp_tools", {});
  write("bp_tools", { ...all, [id]: f(all[id] ?? {}) });
};

/** Restore a code from exportCode(). Only known keys, only JSON values; returns how many were restored. */
export function importCode(code: string): number {
  try {
    const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    const json = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
    const { v, data } = JSON.parse(json) as { v: number; data: Record<string, string> };
    if (v !== 1 || typeof data !== "object") return 0;
    const good = KEYS.filter((k) => typeof data?.[k] === "string");
    for (const k of good) if (k !== "bp_lens") JSON.parse(data[k]); // all of it must be JSON before anything is replaced
    if (!good.length) return 0;
    Object.keys(localStorage).filter((k) => k.startsWith("bp_") && k !== "bp_tools").forEach((k) => localStorage.removeItem(k)); // notes typed here stay here
    good.forEach((k) => localStorage.setItem(k, data[k]));
    const n = good.length;
    window.dispatchEvent(new Event(EVT));
    return n;
  } catch {
    return 0;
  }
}

/** Erase everything the app keeps on this device (§9: delete, effective immediately). */
export function eraseAll() {
  try {
    Object.keys(localStorage).filter((k) => k.startsWith("bp_")).forEach((k) => localStorage.removeItem(k));
  } catch {}
  window.dispatchEvent(new Event(EVT));
}
