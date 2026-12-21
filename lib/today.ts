/** Days since the epoch, UTC — the key for "today's" rotating card. */
export function dayNumber(now: number = Date.now()): number {
  return Math.floor(now / 86_400_000);
}

/** The item for a given day, rotating through the list. */
export function pickForDay<T>(items: readonly T[], day: number): T {
  return items[((day % items.length) + items.length) % items.length];
}
