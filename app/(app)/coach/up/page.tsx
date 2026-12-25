import { COACH_NEXT } from "@/components/coach/next";
import { MomentList } from "@/components/coach/MomentList";
import { Page } from "@/components/shell/Page";
import { SubNav } from "@/components/shell/SubNav";

export const metadata = { title: "Coming up" };

/** Not linked from anywhere until the owner has said yes to the raise (25 Dec 2026). */
export default function ComingUp() {
  return (
    <Page title="Coach">
      <SubNav label="Coach" items={COACH_NEXT} at="/coach/up" />
      <MomentList />
    </Page>
  );
}
