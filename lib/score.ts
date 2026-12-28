/** The score on Today: what lifts each skill, and by how much. Pure. Every number is worked out with the rating's own sums (lib/check.ts), never made up. */
import { z } from "zod";
import RAW from "@/data/skills.json";
import type { LessonPack } from "./content/schemas";
import type { Lessons } from "./lesson/state";
import { AXES, type AxisId } from "./onboarding/config";
import type { Records } from "./presence";
import type { Rating } from "./check";
import { axisOf, lately, NEED, type Answers } from "./skills";

const t = z.string().min(3);
export const SKILLS = z.record(z.enum(AXES.map((a) => a.id) as [AxisId, ...AxisId[]]), z.strictObject({ photo: t, what: t, moves: z.array(t).length(3) })).parse(RAW);

/** Is there anything behind the number yet: the first questions, the full check, or four answers in one skill. */
export const isKnown = (profile: unknown, r: Rating, answers: Answers) => !!profile || r.measuredAt !== null || Object.values(lately(answers)).some((x) => x.length >= NEED);

/** The next round number to go for: 54 → 60. */
export const nextTen = (n: number) => (n >= 100 ? null : Math.floor(n / 10) * 10 + 10);

/** The records as they would be with this lesson finished and every question right, or this video seen to the end. */
export const withLesson = (r: Records, item: string, at: number): Records => ({ ...r, lessons: { ...r.lessons, [`X-X-${item}`]: { completedAt: at, quizRight: 1, quizTotal: 1 } } });
export const withVideo = (r: Records, id: string, at: number): Records => ({ ...r, watched: [...new Set([...r.watched, id])], used: { ...r.used, [id]: { at } } });

export interface Miss { id: string; q: string; a: string; packId: string; title: string }
/** Questions of this skill they missed, in the cards or in a lesson, newest first where the day is known. Only from lessons they can open. */
export function missed(ax: AxisId, path: LessonPack[], answers: Answers, lessons: Lessons, max = 3): Miss[] {
  const packs = path.filter((p) => axisOf(p.itemId) === ax);
  const all = packs.flatMap((p) => p.quiz.map((q) => ({ p, q })));
  const card = (id: string) => answers[`quiz:${id}`];
  const out = all.filter(({ p, q }) => { const c = card(q.id), l = lessons[p.id]?.answers?.[q.id]; return c ? c[1] === 0 : l !== undefined && l !== q.answerIndex; });
  return out.sort((a, b) => (card(b.q.id)?.[0] ?? 0) - (card(a.q.id)?.[0] ?? 0)).slice(0, max).map(({ p, q }) => ({ id: q.id, q: q.question, a: q.options[q.answerIndex], packId: p.id, title: p.title }));
}
