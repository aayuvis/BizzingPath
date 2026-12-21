"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LENS_COOKIE } from "@/lib/prefs";
import { LENSES } from "@/lib/content/schemas";

export async function setLens(formData: FormData) {
  const lens = String(formData.get("lens") ?? "");
  if (!(LENSES as readonly string[]).includes(lens)) return;
  (await cookies()).set(LENS_COOKIE, lens, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/", "layout");
}
