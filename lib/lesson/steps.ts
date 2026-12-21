/**
 * A pack → the lesson player's screens, one idea per screen (BUILD.md §6.4).
 * Pure: the order of sections is the doc's; nothing is added but the private intro.
 */
import type { LessonPack } from "../content/schemas";

export type Step =
  | { kind: "private" }
  | { kind: "hook" }
  | { kind: "card"; i: number }
  | { kind: "compare" }
  | { kind: "phrases" }
  | { kind: "beforeAfter" }
  | { kind: "story" }
  | { kind: "quiz"; i: number }
  | { kind: "practice" }
  | { kind: "drills" }
  | { kind: "assignment" }
  | { kind: "checkpoint" };

export function buildSteps(p: LessonPack): Step[] {
  const s: Step[] = [];
  if (p.privateScreens) s.push({ kind: "private" });
  s.push({ kind: "hook" });
  p.cards.forEach((_, i) => s.push({ kind: "card", i }));
  if (p.compare?.rows.length) s.push({ kind: "compare" });
  if (p.phrases.length) s.push({ kind: "phrases" });
  if (p.beforeAfter.length) s.push({ kind: "beforeAfter" });
  s.push({ kind: "story" });
  p.quiz.forEach((_, i) => s.push({ kind: "quiz", i }));
  s.push({ kind: "practice" }, { kind: "drills" }, { kind: "assignment" }, { kind: "checkpoint" });
  return s;
}

/** The section a step belongs to, for the top bar. */
export const SECTION: Record<Step["kind"], string> = {
  private: "Said privately",
  hook: "Start",
  card: "Lesson",
  compare: "Back home vs here",
  phrases: "Phrases",
  beforeAfter: "Before & after",
  story: "Story",
  quiz: "Quick check",
  practice: "Practice",
  drills: "Daily drills",
  assignment: "Challenge",
  checkpoint: "Checkpoint",
};

/** A quiz step can't be passed unanswered; everything else can. */
export function blocked(step: Step, p: LessonPack, answers: Record<string, number>): boolean {
  return step.kind === "quiz" && answers[p.quiz[step.i].id] === undefined;
}

export function quizScore(p: LessonPack, answers: Record<string, number>) {
  return { right: p.quiz.filter((q) => answers[q.id] === q.answerIndex).length, total: p.quiz.length };
}
