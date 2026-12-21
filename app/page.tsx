import { redirect } from "next/navigation";

// Onboarding (screens 1–18) arrives in Phase 3; until then the app opens on Today.
export default function Root() {
  redirect("/today");
}
