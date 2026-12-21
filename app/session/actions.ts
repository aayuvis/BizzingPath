"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { AT_COOKIE } from "@/lib/progress";
import { loadIndex } from "@/lib/content/load";
import type { Position } from "@/lib/sessions/compose";

/** Save where a finished session leaves the user. Only a known pack id and two small integers are kept. */
export async function savePosition(p: Position) {
  if (!loadIndex().some((x) => x.id === p?.packId)) return;
  const n = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < 100 ? (v as number) : 0);
  const value = JSON.stringify({ packId: p.packId, cardsDone: n(p.cardsDone), quizDone: n(p.quizDone) });
  (await cookies()).set(AT_COOKIE, value, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}
