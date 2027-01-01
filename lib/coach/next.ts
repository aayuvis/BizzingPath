/** What is next at work, and by when. Taps only, kept on the device. Pure. */
import { GOALS, type GoalId } from "../onboarding/config";

export interface Next { id: GoalId; /** a day number (lib/today.ts), or no date */ due: number | null }
export const NO_NEXT: Next[] = [];
export const MAX_NEXT = 2;
export const WHEN = [["This month", 30], ["In 3 months", 91], ["In 6 months", 182], ["In a year", 365], ["No date", null]] as const;

/** A damaged or foreign value counts as none. */
export const sound = (l: unknown): Next[] => (Array.isArray(l) ? l.filter((x): x is Next => !!x && GOALS.some((g) => g.id === x.id) && (x.due === null || Number.isInteger(x.due))) : []);
/** The nearest first; no date last. */
export const inOrder = (l: Next[]) => [...l].sort((a, b) => (a.due ?? 1e9) - (b.due ?? 1e9));
/** "by June", "this month", "was for June", or nothing. */
export function byWhen(due: number | null, today: number): string {
  if (due === null) return "";
  const at = (d: number) => new Date(d * 86_400_000), month = (d: number) => at(d).toLocaleDateString("en-US", { month: "long", timeZone: "UTC", ...(at(d).getUTCFullYear() > at(today).getUTCFullYear() && d - today > 300 ? { year: "numeric" } : {}) });
  return due < today ? `was for ${month(due)}` : due - today <= 30 ? "in the next month" : `by ${month(due)}`;
}
