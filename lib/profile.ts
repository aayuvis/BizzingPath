"use client";
import type { Lens } from "./content/schemas";
import { AXES } from "./onboarding/config";
import { buildPlan, place, type Answers, type StartLevel } from "./onboarding/placement";
import { startShape, type Evidence, type Shape } from "./presence";
import { itemOf, useKey, type Challenge, type CheckpointRating, type Lessons } from "./lesson/state";
import { savePosition, setLens } from "./store";

/** Where the person started. Taps only: no name, no age, no visa, nothing typed (§9). */
export interface Profile {
  v: 1;
  answers: Answers;
  start: Shape;
  startLevel: StartLevel;
  leaders: boolean; // the table points at Levels 3–4, which are not open yet
  order: string[];
  reasons: Record<string, string>;
  createdAt: number;
}

export function makeProfile(answers: Answers, items: string[], level?: StartLevel): Profile {
  const pl = place(answers);
  const startLevel = level ?? pl.level;
  return { v: 1, answers, start: startShape(answers), startLevel, leaders: pl.target > 2, ...buildPlan(answers, items, startLevel), createdAt: Date.now() };
}

export function saveProfile(p: Profile, lens: Lens, packIdOf: (item: string) => string | undefined) {
  try {
    localStorage.setItem("bp_profile", JSON.stringify(p));
  } catch {}
  const first = packIdOf(p.order[0]);
  if (first) savePosition({ packId: first, cardsDone: 0, quizDone: 0 });
  setLens(lens);
}

/** undefined = not read yet; null = none. A damaged or foreign value counts as none. */
export function useProfile(): Profile | null | undefined {
  const p = useKey<Profile | false>("bp_profile", false);
  if (p === null) return undefined;
  const ok = p && p.v === 1 && Array.isArray(p.order) && p.start && AXES.every((a) => typeof p.start[a.id] === "number");
  return ok ? p : null;
}

/** Evidence per framework item, whatever lens it was learned in. */
export function useEvidence(): Record<string, Evidence> {
  const lessons = useKey<Lessons>("bp_lessons", {}) ?? {};
  const challenges = useKey<Record<string, Challenge>>("bp_challenges", {}) ?? {};
  const checks = useKey<Record<string, CheckpointRating>>("bp_checkpoints", {}) ?? {};
  const ev: Record<string, Evidence> = {};
  const at = (id: string) => (ev[itemOf(id)] ??= { learned: false, quiz: 0, applied: false, proved: false });
  for (const [id, l] of Object.entries(lessons))
    if (l.completedAt) {
      const e = at(id);
      e.learned = true;
      e.quiz = Math.max(e.quiz, l.quizTotal ? (l.quizRight ?? 0) / l.quizTotal : 0);
    }
  for (const [id, c] of Object.entries(challenges)) if (c.outcome === "done") at(id).applied = true;
  for (const [id, c] of Object.entries(checks)) if (c.first !== undefined && c.rating > c.first) at(id).proved = true;
  return ev;
}
