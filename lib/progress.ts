import { cookies } from "next/headers";
import type { LessonPack } from "./content/schemas";
import { resolvePosition } from "./sessions/advance";
import type { Position } from "./sessions/compose";

/**
 * Where the user is on their Path. Until Supabase progress (Phase 3) it is a
 * cookie holding a pack id and two counters — no free text, nothing personal.
 */
export const AT_COOKIE = "bp_at";

export async function currentPosition(path: LessonPack[]): Promise<Position> {
  let raw: unknown = null;
  try {
    raw = JSON.parse((await cookies()).get(AT_COOKIE)?.value ?? "null");
  } catch {}
  return resolvePosition(path, raw);
}
