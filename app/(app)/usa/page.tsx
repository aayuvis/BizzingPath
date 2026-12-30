import { HIDDEN } from "@/lib/ld";
import { Page } from "@/components/shell/Page";
import { UsaView } from "@/components/usa/UsaView";

export const metadata = { title: "Understand the US", robots: HIDDEN };

export default function UsaScreen() {
  return (
    <Page title="Understand the US">
      <UsaView />
    </Page>
  );
}
