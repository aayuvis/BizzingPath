import { Page } from "@/components/shell/Page";
import { UsaView } from "@/components/usa/UsaView";

export const metadata = { title: "Understand the US" };

export default function UsaScreen() {
  return (
    <Page title="Understand the US">
      <UsaView />
    </Page>
  );
}
