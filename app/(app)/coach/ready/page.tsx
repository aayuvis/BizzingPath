import { HIDDEN } from "@/lib/ld";
import { COACH } from "@/components/coach/nav";
import { DressCard } from "@/components/dress/DressCard";
import { Page } from "@/components/shell/Page";
import { SubNav } from "@/components/shell/SubNav";
import { ToolsCard } from "@/components/tools/ToolsCard";
import { UsaCard } from "@/components/usa/UsaCard";

export const metadata = { title: "Get ready", robots: HIDDEN };

export default function ReadyScreen() {
  return (
    <Page title="Coach">
      <SubNav label="Coach" items={COACH} at="/coach/ready" />
      <div className="grid gap-4 lg:grid-cols-2"><DressCard /><ToolsCard /><UsaCard /></div>
    </Page>
  );
}
