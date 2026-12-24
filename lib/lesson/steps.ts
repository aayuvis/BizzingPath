/**
 * A pack → the lesson player's screens, one idea per screen (BUILD.md §6.4).
 * Pure. The doc's order, with one change (the owner, 21 Dec 2026, "still very bland"): the
 * before/after pairs become a pick between two lines, one after every second card, so there
 * is something to do every minute. Added: the private intro, and the videos about the lesson
 * (the owner, 24 Dec 2026).
 */
import type { LessonPack } from "../content/schemas";

export type Step =
  | { kind: "private" }
  | { kind: "hook" }
  | { kind: "card"; i: number }
  | { kind: "compare" }
  | { kind: "phrases" }
  | { kind: "beforeAfter"; i: number }
  | { kind: "story" }
  | { kind: "watch" }
  | { kind: "quiz"; i: number }
  | { kind: "practice" }
  | { kind: "drills" }
  | { kind: "assignment" }
  | { kind: "checkpoint" };

function ordered(p: LessonPack, spread: boolean, watch: boolean): Step[] {
  const s: Step[] = [];
  if (p.privateScreens) s.push({ kind: "private" });
  s.push({ kind: "hook" });
  const pairs = p.beforeAfter.map((_, i): Step => ({ kind: "beforeAfter", i }));
  p.cards.forEach((_, i) => {
    s.push({ kind: "card", i });
    if (spread && i % 2 && i < p.cards.length - 1 && pairs.length) s.push(pairs.shift()!);
  });
  if (p.compare?.rows.length) s.push({ kind: "compare" });
  if (p.phrases.length) s.push({ kind: "phrases" });
  s.push(...(spread ? pairs : pairs.slice(0, 1))); // the old order had them on one screen
  s.push({ kind: "story" });
  if (watch) s.push({ kind: "watch" });
  p.quiz.forEach((_, i) => s.push({ kind: "quiz", i }));
  s.push({ kind: "practice" }, { kind: "drills" }, { kind: "assignment" }, { kind: "checkpoint" });
  return s;
}

/** `watch`: there are videos about this lesson; they come after its story, before the questions. */
export const buildSteps = (p: LessonPack, watch = false) => ordered(p, true, watch);

/** A place saved in an older order (1: the doc's, 2: before the videos), found again in this one. */
export function movedStep(p: LessonPack, old: number, watch = false, order: 1 | 2 = 1): number {
  const was = ordered(p, order === 2, false)[old];
  return Math.max(0, buildSteps(p, watch).findIndex((s) => s.kind === was?.kind && (!("i" in s) || s.i === (was as { i: number }).i)));
}

/** The section a step belongs to, for the top bar. */
export const SECTION: Record<Step["kind"], string> = {
  private: "Said privately",
  hook: "Start",
  card: "Lesson",
  compare: "Back home vs here",
  phrases: "Phrases",
  beforeAfter: "Your call",
  story: "Story",
  watch: "See it happen",
  quiz: "Quick check",
  practice: "Practice",
  drills: "Daily drills",
  assignment: "Challenge",
  checkpoint: "Checkpoint",
};

export const pairKey = (i: number) => `pair${i}`;

/** A question or a pick can't be passed unanswered; everything else can. */
export function blocked(step: Step, p: LessonPack, answers: Record<string, number>): boolean {
  return (step.kind === "quiz" && answers[p.quiz[step.i].id] === undefined) || (step.kind === "beforeAfter" && answers[pairKey(step.i)] === undefined);
}

export function quizScore(p: LessonPack, answers: Record<string, number>) {
  return { right: p.quiz.filter((q) => answers[q.id] === q.answerIndex).length, total: p.quiz.length };
}
