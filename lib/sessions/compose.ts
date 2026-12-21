/**
 * Moments → sessions (docs/design/MOMENTS.md). Pure functions: given the packs
 * on the user's path and where they are, cut a session that fits the time they
 * have. The composer only SELECTS content; it never writes lesson text.
 */
import type { LessonPack } from "../content/schemas";

export const MOMENTS = ["two", "coffee", "commute", "drive", "evening"] as const;
export type Moment = (typeof MOMENTS)[number];

export const MOMENT_META: Record<Moment, { label: string; minutes: string; mode: string }> = {
  two: { label: "Two minutes", minutes: "2 min", mode: "One thumb" },
  coffee: { label: "Coffee break", minutes: "5 min", mode: "Interactive" },
  commute: { label: "Commute", minutes: "10–15 min", mode: "Read a full lesson" },
  drive: { label: "Drive", minutes: "15–30 min", mode: "Hands-free audio" },
  evening: { label: "Evening rehearsal", minutes: "5–8 min", mode: "Voice role-play" },
};

export type Unit =
  | { kind: "hook"; packId: string; seconds: number }
  | { kind: "card"; packId: string; index: number; seconds: number }
  | { kind: "compare"; packId: string; seconds: number }
  | { kind: "phrase"; packId: string; index: number; seconds: number }
  | { kind: "beforeAfter"; packId: string; index: number; seconds: number }
  | { kind: "story"; packId: string; seconds: number }
  | { kind: "quiz"; packId: string; index: number; seconds: number }
  | { kind: "roleplay" | "drill"; packId: string; seconds: number };

export interface Session {
  moment: Moment;
  units: Unit[];
  seconds: number;
  packIds: string[];
}

/** Where the user is inside a pack: which cards and quiz items they have already done. */
export interface Position {
  packId: string;
  cardsDone: number;
  quizDone: number;
}

const READ_WPM = 200;
const SPEAK_WPM = 150;
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const readSecs = (s: string) => Math.max(8, Math.round((words(s) / READ_WPM) * 60));
const speakSecs = (s: string) => Math.max(4, Math.round((words(s) / SPEAK_WPM) * 60));

const cardText = (p: LessonPack, i: number) => {
  const c = p.cards[i];
  return [c.title, ...c.body, ...c.bullets, c.whatToDo ?? ""].join(" ");
};

function unitsFor(p: LessonPack, spoken = false) {
  // A drive is heard, not read: time it at speaking pace.
  const t = spoken ? speakSecs : readSecs;
  return {
    hook: { kind: "hook", packId: p.id, seconds: t(p.hook.quote ?? "") + 5 } as Unit,
    card: (i: number) => ({ kind: "card", packId: p.id, index: i, seconds: t(cardText(p, i)) }) as Unit,
    compare: { kind: "compare", packId: p.id, seconds: 10 * (p.compare?.rows.length ?? 0) } as Unit,
    phrase: (i: number) => ({ kind: "phrase", packId: p.id, index: i, seconds: speakSecs(p.phrases[i].text) * 2 + 4 }) as Unit,
    beforeAfter: (i: number) =>
      ({ kind: "beforeAfter", packId: p.id, index: i, seconds: readSecs(p.beforeAfter[i].before + " " + p.beforeAfter[i].after) + 5 }) as Unit,
    story: { kind: "story", packId: p.id, seconds: t(p.story.body.join(" ")) } as Unit,
    quiz: (i: number) => ({ kind: "quiz", packId: p.id, index: i, seconds: 20 }) as Unit,
    practice: (p.roleplay
      ? { kind: "roleplay", packId: p.id, seconds: p.level === "L4" ? 360 : 240 }
      : { kind: "drill", packId: p.id, seconds: 120 }) as Unit,
  };
}

const total = (u: Unit[]) => u.reduce((s, x) => s + x.seconds, 0);

/** Rotate a list so a session on a later day starts somewhere new. */
const some = (len: number, n: number, seed: number) => Array.from({ length: Math.min(n, len) }, (_, k) => (seed + k) % len);

/**
 * Compose a session. `path` is the user's packs in Path order (one lens); `at`
 * is where they are. `seed` (e.g. the day number) varies what repeats.
 */
export function compose(moment: Moment, path: LessonPack[], at: Position, seed = 0): Session {
  const start = Math.max(0, path.findIndex((p) => p.id === at.packId));
  const cur = path[start];
  const u = unitsFor(cur);
  const units: Unit[] = [];

  switch (moment) {
    case "two": {
      // Two phrases to say, one question, two rewrites to flip.
      some(cur.phrases.length, 2, seed).forEach((i) => units.push(u.phrase(i)));
      units.push(u.quiz(Math.min(at.quizDone, cur.quiz.length - 1)));
      some(cur.beforeAfter.length, 2, seed).forEach((i) => units.push(u.beforeAfter(i)));
      break;
    }
    case "coffee": {
      // The next three unread cards, then the table (first break) or the story (later ones),
      // two phrases to say, a rewrite, and two questions.
      const from = Math.min(at.cardsDone, Math.max(0, cur.cards.length - 3));
      for (let i = from; i < Math.min(from + 3, cur.cards.length); i++) units.push(u.card(i));
      units.push(from === 0 && cur.compare ? u.compare : u.story);
      some(cur.phrases.length, 2, seed + from).forEach((i) => units.push(u.phrase(i)));
      some(cur.beforeAfter.length, 1, seed + from).forEach((i) => units.push(u.beforeAfter(i)));
      const q0 = Math.min(at.quizDone, Math.max(0, cur.quiz.length - 2));
      for (let i = q0; i < Math.min(q0 + 2, cur.quiz.length); i++) units.push(u.quiz(i));
      break;
    }
    case "commute": {
      units.push(u.hook);
      for (let i = at.cardsDone; i < cur.cards.length; i++) units.push(u.card(i));
      if (cur.compare) units.push(u.compare);
      units.push(u.story);
      for (let i = at.quizDone; i < cur.quiz.length; i++) units.push(u.quiz(i));
      break;
    }
    case "drive": {
      // Hands-free: listen to whole packs back to back until ~20 minutes. No quiz, no taps.
      for (let k = start; k < path.length && total(units) < 20 * 60; k++) {
        const p = path[k];
        const v = unitsFor(p, true);
        units.push(v.hook);
        p.cards.forEach((_, i) => units.push(v.card(i)));
        units.push(v.story);
        p.phrases.forEach((_, i) => units.push(v.phrase(i)));
      }
      break;
    }
    case "evening": {
      units.push(u.practice);
      break;
    }
  }
  return { moment, units, seconds: total(units), packIds: [...new Set(units.map((x) => x.packId))] };
}

/** How many distinct sessions of a moment a path holds before content repeats. */
export function capacity(moment: Moment, path: LessonPack[]): number {
  switch (moment) {
    case "two":
      return path.reduce((s, p) => s + p.quiz.length, 0);
    case "coffee":
      return path.reduce((s, p) => s + Math.ceil(p.cards.length / 3), 0);
    case "commute":
    case "evening":
      return path.length;
    case "drive": {
      let n = 0;
      for (let k = 0; k < path.length; ) {
        const s = compose("drive", path, { packId: path[k].id, cardsDone: 0, quizDone: 0 });
        n++;
        k += s.packIds.length;
      }
      return n;
    }
  }
}

/** "12 minutes (lesson 6, quiz 2, role-play 4)" → 12; null if the doc gives no number. */
export function packMinutes(p: LessonPack): number | null {
  const m = /(\d+)\s*min/.exec(p.meta.time ?? "");
  return m ? Number(m[1]) : null;
}
