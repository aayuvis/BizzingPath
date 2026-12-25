import { Page } from "@/components/shell/Page";
import { CultureView } from "@/components/culture/CultureView";

export const metadata = { title: "Sayings and small talk" };

export default function ReferenceScreen() {
  return (
    <Page title="Speak">
      <CultureView />
    </Page>
  );
}
