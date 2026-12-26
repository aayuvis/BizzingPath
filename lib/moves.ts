/**
 * Work moments, five for every lesson (data/feed/moves.json): what you'd do, what someone means, what to say.
 * They make Swipe about the person: today's lesson first, then their level and their lowest skills (lib/skills.ts).
 */
import data from "../data/feed/moves.json";

export type Moment = { id: string; item: string; q: string; why: string } & ({ kind: "do" | "mean"; right: string; wrong: string[] } | { kind: "say"; ok: boolean; better: string });
export const WORK_MOVES = data as Moment[];
export const moveClips = (): { text: string; voice: "face-f3" }[] => WORK_MOVES.flatMap((m) => (m.kind === "say" ? [{ text: m.better, voice: "face-f3" as const }] : []));
