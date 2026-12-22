/** The coached rehearsals: which five, and who says what. Shared by the app and the server; the words come from the lessons. */
import type { LessonPack } from "../content/schemas";
import { cap, lineOf } from "../daily";

export const PILOT = ["IN-L0-0.3", "IN-L1-1.1", "IN-L1-1.3", "IN-L2-2.4", "IN-L4-4.3"] as const;
export const isPilot = (id: string) => (PILOT as readonly string[]).includes(id);
/** The longest a single answer may run. */
export const MAX_SECS = 45;

/** What each answer replies to. `null`: you speak first. */
export function turnsOf(p: LessonPack): (string | null)[] {
  const rp = p.roleplay!;
  const first = rp.openingLine?.replace(/^“|”$/g, "") ?? lineOf(rp.scene);
  const twist = lineOf(rp.twist);
  return twist ? [first ? cap(first) : null, cap(twist)] : [first ? cap(first) : null];
}

export interface Row { area: string; score: number | null; quote: string | null; why: string }
export interface Card {
  status: "ok" | "unclear" | "distress" | "offtopic";
  rows: Row[];
  /** the average of the rows that could be scored, to the nearest half */
  overall: number | null;
  landed: { quote: string; why: string } | null;
  change: { original: string; better: string; why: string } | null;
  transcript: string[];
  wpm: number | null;
  fillers: number;
  /** they raised a visa, legal, tax or health matter: point to HR or an attorney */
  refer: boolean;
}
