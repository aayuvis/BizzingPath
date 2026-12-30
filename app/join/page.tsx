import { meta } from "@/lib/ld";
import { notFound } from "next/navigation";
import { Join } from "@/components/members/Join";
import { MEMBERS_ON } from "@/lib/members/plans";

export const metadata = meta({ title: "Join", path: "/join/", description: "Join Uprooters Club: 7 free days, then monthly or yearly. Cancel any time, and a full refund within 14 days of paying." });

export default function JoinPage() {
  if (!MEMBERS_ON) notFound();
  return <Join />;
}
