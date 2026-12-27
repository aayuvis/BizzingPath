import { notFound } from "next/navigation";
import { Join } from "@/components/members/Join";
import { MEMBERS_ON } from "@/lib/members/plans";

export const metadata = { title: "Join" };

export default function JoinPage() {
  if (!MEMBERS_ON) notFound();
  return <Join />;
}
