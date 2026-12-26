/**
 * Lessons that touch employment, visa or pay law carry a footnote. They no longer wait for a lawyer (the owner,
 * 26 Dec 2026): each legal fact in them was compared with official guidance that day (docs/reference/legal-check.md),
 * and every one sends the reader to HR or an attorney for their own case. Still kept out of the daily cards.
 */
import type { LessonPack } from "./schemas";

export const LEGAL_NOTE = "General information, not legal advice. Laws differ by state and they change. For your own case, ask HR or an attorney.";
export const needsNote = (p: Pick<LessonPack, "flags">) => p.flags.some((f) => f.kind === "legal_review");
