import { connection } from "next/server";
import { currentUser } from "./supabase/server";
import { supabaseConfig } from "./supabase/config";

/**
 * Who may open /admin. With Supabase: a signed-in user whose email is in
 * ADMIN_EMAILS. Without it (local build, before keys exist): development only,
 * or ADMIN_OPEN=1 for a private preview. Never open in production by default.
 */
export async function adminAccess(): Promise<{ ok: boolean; why: string }> {
  await connection(); // decided per request, never baked into a prerender
  if (!supabaseConfig()) {
    if (process.env.NODE_ENV !== "production" || process.env.ADMIN_OPEN === "1")
      return { ok: true, why: "Supabase not configured — open in development" };
    return { ok: false, why: "Supabase is not configured, and the admin is closed in production." };
  }
  const user = await currentUser();
  if (!user?.email) return { ok: false, why: "Sign in to open the admin." };
  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes(user.email.toLowerCase())
    ? { ok: true, why: "admin" }
    : { ok: false, why: "This account is not an admin." };
}
