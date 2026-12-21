/**
 * BUILD.md §2: Levels 3–4 open, but a lesson there flagged `legal_review` waits for the
 * employment lawyer. When they sign one off, record it here (who and when), for example
 *   "IN-L3-3.10": "J. Smith, 12 Jan 2027",
 * and it appears on the path, in the Daily and in drive mode. Then record its audio
 * (tools/voice). A held lesson is not in the published site at all.
 */
import type { LessonPack } from "./schemas";

export const SIGNED_OFF: Record<string, string> = {};

export const heldForLawyer = (p: Pick<LessonPack, "id" | "level" | "flags">) =>
  (p.level === "L3" || p.level === "L4") && p.flags.some((f) => f.kind === "legal_review") && !SIGNED_OFF[p.id];
