import { HIDDEN } from "@/lib/ld";
import { MomentList } from "@/components/coach/MomentList";
import { COACH } from "@/components/coach/nav";
import { Page } from "@/components/shell/Page";
import { SubNav } from "@/components/shell/SubNav";

export const metadata = { title: "Coach", robots: HIDDEN };

export default function CoachScreen() {
  return (
    <Page title="Coach">
      <SubNav label="Coach" items={COACH} at="/coach" />
      <MomentList />
    </Page>
  );
}
