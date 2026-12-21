/** Placement and curriculum (BUILD.md §6.3). Pure; every row is unit-tested. */
import { GOALS, ISSUES, type GoalId, type IssueId, type RoleId, type TimeId } from "./config";

export type StartLevel = 0 | 1 | 2;
export interface Answers {
  time: TimeId;
  role: RoleId;
  issues: IssueId[];
  goal: GoalId;
  /** scenario item id → answered the way it is read here */
  scenarios: Record<string, boolean>;
}
export interface Placement {
  level: StartLevel;
  /** The level the table gives before the R1 cap (Levels 3–4 are not open yet). */
  target: 0 | 1 | 2 | 3 | 4;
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
  const mk = (target: Placement["target"], first: string | null, refreshers = false): Placement => ({
    target,
    level: Math.min(target, 2) as StartLevel,
    first: first ?? weak[0] ?? null,
    refreshers: refreshers || over,
  });
  if (a.role !== "ic") return mk(a.role === "exec" ? 4 : 3, null, a.time !== "2plus");
  if (a.time === "none" || a.time === "lt6m") return mk(0, "0.1");
  if (a.time === "6to24") return mk(0, l0Gaps[0] ?? null);
  return mk(a.goal === "promoted" || a.goal === "pay" ? 2 : 1, null);
}

/** Your rung on the ladder: the role for people who lead, the start level for everyone else. */
export const rungOf = (a: Answers, startLevel: number): number => (a.role === "ic" ? startLevel : place(a).target);

export interface Plan {
  order: string[]; // every item of the path, once
  reasons: Record<string, string>;
}

const FOCUS = 8;

/**
 * The order: the placement's first item, scenario gaps, then the lessons for the
 * situations picked (best lesson of each, then the second…), then the goal; after
 * that the start level onwards, and earlier levels last. Nothing is dropped.
 */
export function buildPlan(a: Answers, items: string[], level: StartLevel = place(a).level): Plan {
  const pl = place(a);
  const lv = (id: string) => Number(id[0]);
  const reasons: Record<string, string> = {};
  const focus: string[] = [];
  // Lessons two levels up wait, except the main lesson for something the person told us.
  const push = (id: string, why: string, asked = false) => {
    if (!items.includes(id) || focus.includes(id) || focus.length >= FOCUS || (!asked && lv(id) > level + 1)) return;
    focus.push(id);
    reasons[id] = why;
  };
  const weak = Object.keys(a.scenarios).filter((k) => !a.scenarios[k]).sort();
  if (pl.first && level === pl.level) push(pl.first, weak.includes(pl.first) ? "From your scenario answer" : "The ground rule everything else sits on");
  weak.forEach((id) => push(id, "From your scenario answer"));
  const picked = a.issues.map((i) => ISSUES.find((x) => x.id === i)!).filter(Boolean);
  for (let k = 0; k < 3; k++) picked.forEach((i) => i.items[k] && push(i.items[k], `“${i.label}”`, k === 0));
  const goal = GOALS.find((g) => g.id === a.goal);
  goal?.items.forEach((id, k) => push(id, `Goal: ${goal.label.toLowerCase()}`, k === 0));
  const rest = items.filter((id) => !focus.includes(id));
  const ahead = rest.filter((id) => lv(id) >= level);
  const behind = rest.filter((id) => lv(id) < level);
  // Refreshers (6–24 month managers; two Level 0 gaps) come before the new level.
  return { order: pl.refreshers ? [...focus, ...behind, ...ahead] : [...focus, ...ahead, ...behind], reasons };
}
