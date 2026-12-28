/**
 * What someone chose from the Library (`bp_plan`): one program on, one single thing first, and a list for later.
 * Later is a list, not a calendar: nothing on it is ever late. Pure, and holds no titles: state.ts carries it everywhere.
 *
 * A ref: "p:ready" a program, "2.3" or "W1" a lesson, "v:weak-ties" a video, "jobs:profile" and "interview:aloud" a step.
 */
export interface Plan { on: string | null; next: string | null; later: string[] }
export const NO_PLAN: Plan = { on: null, next: null, later: [] };
export const programRef = (id: string) => `p:${id}`;
const isProgram = (ref: string) => ref.startsWith("p:");

/** Before the Library, journeys were a list with the newest first. The first stays on; the others wait. */
export const fromJourneys = (added: string[]): Plan => ({ on: added[0] ?? null, next: null, later: added.slice(1).map(programRef) });

export const whereIs = (p: Plan, ref: string): "on" | "next" | "later" | null =>
  p.on !== null && programRef(p.on) === ref ? "on" : p.next === ref ? "next" : p.later.includes(ref) ? "later" : null;

export const drop = (p: Plan, ref: string): Plan =>
  whereIs(p, ref) === null ? p : { on: whereIs(p, ref) === "on" ? null : p.on, next: p.next === ref ? null : p.next, later: p.later.filter((x) => x !== ref) };

/** Do next. What it takes the place of goes to the top of Later, unless `over`: that one is finished. */
export function doNext(p: Plan, ref: string, over = false): Plan {
  if (whereIs(p, ref) === "on" || whereIs(p, ref) === "next") return p;
  const q = drop(p, ref), was = isProgram(ref) ? q.on && programRef(q.on) : q.next;
  const later = was && !over ? [was, ...q.later] : q.later;
  return isProgram(ref) ? { ...q, on: ref.slice(2), later } : { ...q, next: ref, later };
}
/** Save for later: also how the one that's on is put aside. */
export const saveLater = (p: Plan, ref: string): Plan => { if (whereIs(p, ref) === "later") return p; const q = drop(p, ref); return { ...q, later: [...q.later, ref] }; };
