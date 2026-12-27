import { Legal } from "@/components/members/Legal";
import { TERMS, UPDATED } from "@/lib/members/legal";

export const metadata = { title: "Terms" };

export default function TermsPage() {
  return <Legal title="Terms" updated={UPDATED} sections={TERMS} />;
}
