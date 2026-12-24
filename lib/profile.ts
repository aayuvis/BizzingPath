"use client";
import { useEffect, useMemo } from "react";
import type { Lens } from "./content/schemas";
import { ALL_ITEMS, AXES, settled } from "./onboarding/config";
import { buildPlan, place, rungOf, type Answers, type StartLevel } from "./onboarding/placement";
import { evidenceSince, startShape, type Evidence, type Records, type Shape } from "./presence";
import { EMPTY_CHECK, type CheckLog } from "./check";
import { keepUpgrade, useKey, type Challenge, type CheckpointRating, type Lessons, type UsedLog } from "./lesson/state";
import { savePosition, setLens } from "./store";

/** Where the person started. Taps only: no name, no age, no visa, nothing typed (§9). */
export interface Profile {
  v: 1 | 2 | 3;
  answers: Answers;
  start: Shape;
  startLevel: StartLevel;
  order: string[];
  reasons: Record<string, string>;
  createdAt: number;
}

export function makeProfile(answers: Answers, items: string[], level?: StartLevel): Profile {
  const startLevel = level ?? place(answers).level;
  return { v: 3, answers, start: startShape(answers), startLevel, ...buildPlan(answers, items, startLevel), createdAt: Date.now() };
}

export function saveProfile(p: Profile, lens: Lens, packIdOf: (item: string) => string | undefined) {
  try {
    localStorage.setItem("bp_profile", JSON.stringify(p));
  } catch {}
  const first = packIdOf(p.order[0]);
  if (first) savePosition({ packId: first, cardsDone: 0, quizDone: 0 });
  setLens(lens);
}

/** Put these lessons next on the plan, with why. A lesson half done stays the current one. */
export function putFirst(p: Profile, ids: { id: string; why: string }[], packIdOf: (item: string) => string | undefined, begun: boolean) {
  const first = ids.map((x) => x.id);
  const next = { ...p, order: [...first, ...p.order.filter((x) => !first.includes(x))], reasons: { ...p.reasons, ...Object.fromEntries(ids.map((x) => [x.id, x.why])) } };
  try {
    localStorage.setItem("bp_profile", JSON.stringify(next));
  } catch {}
  const go = packIdOf(first[0]);
  if (go && !begun) savePosition({ packId: go, cardsDone: 0, quizDone: 0 });
  window.dispatchEvent(new Event("bp-store"));
}

/** undefined = not read yet; null = none. A damaged or foreign value counts as none. */
export function useProfile(): Profile | null | undefined {
  const p = useKey<Profile | false>("bp_profile", false);
  return useChecked(p);
}

/**
 * Older plans, rebuilt from the same answers with every level in them (Levels 3–4 opened in v3).
 * v1 let time in the US pull people who lead down a level; v2 stopped everyone at Level 2. If that
 * is what the app chose for them they now start at their own level; a level they chose stays.
 */
export function upgrade(p: Profile): Profile {
  if (p.v === 3) return p;
  const { role, time } = p.answers;
  const appChose = p.v === 1 && role !== "exec" && !settled(time) ? (time === "6to24" ? 1 : 0) : 2;
  const level = role !== "ic" && p.startLevel === appChose ? undefined : p.startLevel;
  return { ...makeProfile(p.answers, ALL_ITEMS, level), createdAt: p.createdAt };
}

/** Keep an upgraded plan, and move on to its first lesson unless one is half done. */
export function useMigration() {
  const stored = useKey<Profile | false>("bp_profile", false);
  const p = useChecked(stored);
  useEffect(() => {
    if (stored && p && stored.v !== p.v) keepUpgrade(p);
  }, [stored, p]);
}

function useChecked(p: Profile | false | null): Profile | null | undefined {
  return useMemo(() => {
    if (p === null) return undefined;
    const ok = p && [1, 2, 3].includes(p.v) && Array.isArray(p.order) && p.start && AXES.every((a) => typeof p.start[a.id] === "number");
    return ok ? upgrade(p) : null;
  }, [p]);
}

/** Everything done on this device that counts towards the rating. */
export function useRecords(): Records {
  const lessons = useKey<Lessons>("bp_lessons", NO);
  const challenges = useKey<Record<string, Challenge>>("bp_challenges", NO);
  const checks = useKey<Record<string, CheckpointRating>>("bp_checkpoints", NO);
  const watched = useKey<string[]>("bp_watched", NONE);
  const used = useKey<UsedLog>("bp_used", NO);
  const toons = useKey<Record<string, number>>("bp_toons", NO);
  return useMemo(() => ({ lessons: lessons ?? NO, challenges: challenges ?? NO, checks: checks ?? NO, watched: watched ?? NONE, used: used ?? NO, toons: toons ?? NO }), [lessons, challenges, checks, watched, used, toons]);
}
const NO = {};
const NONE: string[] = [];

/** Evidence per framework item, whenever it happened. */
export function useEvidence(): Record<string, Evidence> {
  const r = useRecords();
  return useMemo(() => evidenceSince(r, 0), [r]);
}

/** The full check, on this device. null while it is being read; a damaged one counts as none. */
export function useCheck(): CheckLog | null {
  const l = useKey<CheckLog>("bp_check", EMPTY_CHECK);
  return useMemo(() => (l === null ? null : l.v === 1 && Array.isArray(l.checks) && l.checks.every((c) => typeof c.at === "number" && c.a) ? l : EMPTY_CHECK), [l]);
}

/** Your level on the ladder; 0 until you have found your start. */
export function useRung(): number {
  const p = useProfile();
  return p ? rungOf(p.answers, p.startLevel) : 0;
}
