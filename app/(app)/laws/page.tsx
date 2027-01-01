import { HIDDEN } from "@/lib/ld";
import { LAWS } from "@/lib/what";
import { LawsView } from "@/components/laws/LawsView";
import { Page } from "@/components/shell/Page";

export const metadata = { title: LAWS.title, robots: HIDDEN };
export default function LawsScreen() {
  return <Page><LawsView /></Page>;
}
