/**
 * Feature flags — BUILD.md §2. R1 defaults, plus Levels 3 and 4 (the owner, 21 Dec 2026); override with FEATURE_FLAGS, a
 * comma list such as "door.american,-level.4,-voice" (a leading "-" turns one
 * off). The `feature_flags` table takes over once Supabase is connected.
 */
export const DEFAULTS = [
  "lens.IN",
  "lens.CN",
  "lens.DE",
  "lens.JP",
  "lens.KR",
  "lens.US",
  "level.0",
  "level.1",
  "level.2",
  "level.3",
  "level.4",
  "voice",
  "paywall",
] as const;

export function flags(env: string | undefined = process.env.FEATURE_FLAGS): Set<string> {
  const on = new Set<string>(DEFAULTS);
  for (const raw of (env ?? "").split(",").map((s) => s.trim()).filter(Boolean)) {
    if (raw.startsWith("-")) on.delete(raw.slice(1));
    else on.add(raw);
  }
  return on;
}

export const isOn = (key: string, env?: string) => flags(env).has(key);

/** Whether a level is live for users. AD is the American door. */
export function levelLive(levelKey: string, env?: string): boolean {
  return levelKey === "AD" ? isOn("door.american", env) : isOn(`level.${levelKey.slice(1)}`, env);
}
