/**
 * Where a finished session leaves you on the Path. Pure: the server computes the
 * next position when it composes the session, and the client saves it on Finish.
 */
import type { LessonPack } from "../content/schemas";
import type { Position, Session } from "./compose";

export function startOf(path: LessonPack[]): Position {
  return { packId: path[0]?.id ?? "", cardsDone: 0, quizDone: 0 };
}

/** A stored position, checked against today's path; anything stale falls back to the start. */
export function resolvePosition(path: LessonPack[], raw: unknown): Position {
  const r = raw as Partial<Position> | null;
  const p = r && typeof r.packId === "string" ? path.find((x) => x.id === r.packId) : undefined;
  if (!p) return startOf(path);
  const n = (v: unknown, max: number) => (Number.isInteger(v) ? Math.min(Math.max(v as number, 0), max) : 0);
  return { packId: p.id, cardsDone: n(r!.cardsDone, p.cards.length), quizDone: n(r!.quizDone, p.quiz.length) };
}

function after(path: LessonPack[], packId: string): Position {
  const i = path.findIndex((p) => p.id === packId);
  const nxt = path[i + 1] ?? path[i]; // the end of the path stays on its last pack
  return { packId: nxt.id, cardsDone: nxt === path[i] ? nxt.cards.length : 0, quizDone: nxt === path[i] ? nxt.quiz.length : 0 };
}

export function advance(session: Session, path: LessonPack[], at: Position): Position {
  const cur = path.find((p) => p.id === at.packId);
  if (!cur) return startOf(path);
  const own = session.units.filter((u) => u.packId === cur.id);
  const cards = own.filter((u) => u.kind === "card").map((u) => (u.kind === "card" ? u.index + 1 : 0));
  const quiz = own.filter((u) => u.kind === "quiz").map((u) => (u.kind === "quiz" ? u.index + 1 : 0));
  switch (session.moment) {
    case "drive":
      // Heard whole packs: move past the last one played (its quiz waits in the next commute).
      return after(path, session.packIds[session.packIds.length - 1]);
    case "commute":
      return after(path, cur.id);
    case "coffee":
    case "two": {
      const next = {
        packId: cur.id,
        cardsDone: Math.max(at.cardsDone, ...cards, 0),
        quizDone: Math.max(at.quizDone, ...quiz, 0),
      };
      return next.cardsDone >= cur.cards.length && next.quizDone >= cur.quiz.length ? after(path, cur.id) : next;
    }
    case "evening":
      return at;
  }
}
