import { meta } from "@/lib/ld";
import { Legal } from "@/components/members/Legal";
import { TERMS, UPDATED } from "@/lib/members/legal";

export const metadata = meta({ title: "Terms", path: "/terms/", description: "The terms of membership in plain words: the free days, renewal, cancelling and refunds." });

export default function TermsPage() {
  return <Legal title="Terms" updated={UPDATED} sections={TERMS} />;
}
