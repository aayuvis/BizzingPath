/** Placement and curriculum (BUILD.md §6.3). Pure; every row is unit-tested. */
import { goalLabel, GOALS, GROUND, ISSUES, settled, type GoalId, type IssueId, type RoleId, type TimeId } from "./config";

export type StartLevel = 0 | 1 | 2 | 3 | 4;
export interface Answers {
  time: TimeId;
  role: RoleId;
  issues: IssueId[];
  goal?: GoalId;
  /** scenario item id → answered the way it is read here */
  scenarios: Record<string, boolean>;
}
export interface Placement {
  level: StartLevel;
  /** Fixed first item, when the table names one. */
  first: string | null;
  refreshers: boolean;
}

/**
 * Role decides the level for anyone who leads people; time in the US never lowers it
 * (the owner, 21 Dec 2026: a director is not Level 0). Being new here (under two years)
 * brings the ground-rule lessons forward instead. Time only places individual contributors.
 */
export function place(a: Answers): Placement {
  const weak = Object.keys(a.scenarios).filter((k) => !a.scenarios[k]).sort();
  const l0Gaps = weak.filter((k) => k.startsWith("0."));
  const over = l0Gaps.length >= 2;
  const mk = (level: StartLevel, first: string | null, refreshers = false): Placement => ({
    level,
    first: first ?? weak[0] ?? null,
    refreshers: refreshers || over,
  });
  if (a.role !== "ic") return mk(a.role === "exec" ? 4 : 3, null, !settled(a.time));
  if (a.time === "none" || a.time === "lt6m") return mk(0, "0.1");
  if (a.time === "6to24") return mk(0, l0Gaps[0] ?? null);
  return mk(a.goal === "promoted" || a.goal === "pay" ? 2 : 1, null);
}

/** Your rung on the ladder: the role for people who lead, the start level for everyone else. */
export const rungOf = (a: Answers, startLevel: number): number => (a.role === "ic" ? Math.min(startLevel, 2) : place(a).level);

export interface Plan {
  order: string[]; // every item of the path, once
  reasons: Record<string, string>;
}

const FOCUS = 8;

/** Where the path really begins: the nearest level at or below yours that has lessons (the United States has only some levels so far). */
export const baseLevel = (items: readonly string[], level: StartLevel): StartLevel =>
  ([4, 3, 2, 1, 0] as const).find((l) => l <= level && items.some((id) => id.startsWith(`${l}.`))) ?? 0;

/**
 * The order: the placement's first item, scenario gaps, then the lessons for the
 * situations picked (best lesson of each, then the second…), then the goal; after
 * that the start level onwards, and earlier levels last, nearest first. People who lead
 * get the leader's lesson for each situation before the general one. Nothing is dropped.
 */
export function buildPlan(a: Answers, items: string[], level: StartLevel = place(a).level): Plan {
  const pl = place(a);
  const lv = (id: string) => Number(id[0]);
  const base = baseLevel(items, level);
  const reasons: Record<string, string> = {};
  const focus: string[] = [];
  // Lessons two levels up wait, except the main lesson for something the person told us.
  const push = (id: string, why: string, asked = false) => {
    if (!items.includes(id) || focus.includes(id) || focus.length >= FOCUS || (!asked && lv(id) > base + 1)) return;
    focus.push(id);
    reasons[id] = why;
  };
  const weak = Object.keys(a.scenarios).filter((k) => !a.scenarios[k]).sort();
  if (pl.first && level === pl.level) push(pl.first, weak.includes(pl.first) ? "From how you answered the situations" : "The ground rule everything else sits on");
  weak.forEach((id) => push(id, "From how you answered the situations"));
  const picked = a.issues.map((i) => ISSUES.find((x) => x.id === i)!).filter(Boolean);
  const leads = a.role !== "ic";
  const list = (x: { items: readonly string[]; lead: readonly string[] }) => (leads ? x.lead.flatMap((l, k) => [l, x.items[k]]).concat(x.items.slice(x.lead.length)) : x.items);
  const deep = leads ? 4 : 3;
  for (let k = 0; k < deep; k++) picked.forEach((i) => list(i)[k] && push(list(i)[k], `“${i.label}”`, k === 0));
  const answered = (ids: readonly string[]) => ids.some((id) => focus.includes(id));
  picked.forEach((i) => { if (!answered(list(i)) && GROUND[i.id]) push(GROUND[i.id], `“${i.label}”`); });
  const goal = GOALS.find((g) => g.id === a.goal);
  if (goal) list(goal).forEach((id, k) => push(id, `Goal: ${goalLabel(goal, a.role).toLowerCase()}`, k === 0));
  if (goal && !answered(list(goal)) && GROUND[goal.id]) push(GROUND[goal.id], `Goal: ${goalLabel(goal, a.role).toLowerCase()}`);
  const rest = items.filter((id) => !focus.includes(id));
  const ahead = rest.filter((id) => lv(id) >= base);
  const behind = rest.filter((id) => lv(id) < base).sort((x, y) => lv(y) - lv(x)); // stable: framework order inside a level
  if (!pl.refreshers) return { order: [...focus, ...ahead, ...behind], reasons };
  // Refreshers (leaders new here; two Level 0 gaps): one ground rule after each lesson of their own level.
  const ground = behind.filter((id) => lv(id) === 0);
  const mixed = ahead.flatMap((id, k) => (ground[k] ? [id, ground[k]] : [id])).concat(ground.slice(ahead.length));
  return { order: [...focus, ...mixed, ...behind.filter((id) => lv(id) > 0)], reasons };
}
