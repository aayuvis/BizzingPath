/** Days since the epoch on the user's own clock: the day changes at their midnight. */
export function dayNumber(now: number = Date.now()): number {
  return Math.floor((now - new Date(now).getTimezoneOffset() * 60_000) / 86_400_000);
}

/** When that day began, on the user's own clock. */
export const dayStart = (day: number) => { const utc = day * 86_400_000; return utc + new Date(utc).getTimezoneOffset() * 60_000; };

/** The item for a given day, rotating through the list. */
export function pickForDay<T>(items: readonly T[], day: number): T {
  return items[((day % items.length) + items.length) % items.length];
}
