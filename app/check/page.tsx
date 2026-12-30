import { HIDDEN } from "@/lib/ld";
import { CheckFlow } from "@/components/check/CheckFlow";

export const metadata = { title: "The full check", robots: HIDDEN };

export default function CheckPage() {
  return <CheckFlow />;
}
