import { meta } from "@/lib/ld";
import { Legal } from "@/components/members/Legal";
import { DELETE } from "@/lib/members/legal";

export const metadata = meta({ title: "Delete your account", path: "/delete/", description: "How to delete your Uprooters Club account, what is deleted and what is kept." });

export default function DeletePage() {
  return <Legal title="Delete your Uprooters Club account" updated="December 31, 2026" sections={DELETE} />;
}
