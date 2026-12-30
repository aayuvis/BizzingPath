import { HIDDEN } from "@/lib/ld";
import { RefFeed } from "@/components/feed/Feed";

export const metadata = { title: "Get the reference", robots: HIDDEN };

export default function ReferenceCards() {
  return <RefFeed />;
}
