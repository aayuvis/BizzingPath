import { meta } from "@/lib/ld";
import { Legal } from "@/components/members/Legal";
import { PRIVACY, UPDATED } from "@/lib/members/legal";

export const metadata = meta({ title: "Privacy", path: "/privacy/", description: "What Uprooters Club keeps about you, what it never asks, and how to have it deleted." });

export default function PrivacyPage() {
  return <Legal title="Privacy" updated={UPDATED} sections={PRIVACY} />;
}
