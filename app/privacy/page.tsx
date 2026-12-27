import { Legal } from "@/components/members/Legal";
import { PRIVACY, UPDATED } from "@/lib/members/legal";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return <Legal title="Privacy" updated={UPDATED} sections={PRIVACY} />;
}
