import { cookies } from "next/headers";
import { LENSES, type Lens } from "./content/schemas";

/**
 * The user's lens. Until onboarding (Phase 3) and Supabase profiles exist it is a
 * cookie the user sets on Me; India is the default because its Level 0 is the
 * original template.
 */
export const LENS_COOKIE = "bp_lens";

export async function currentLens(): Promise<Lens> {
  const v = (await cookies()).get(LENS_COOKIE)?.value;
  return (LENSES as readonly string[]).includes(v ?? "") ? (v as Lens) : "IN";
}
