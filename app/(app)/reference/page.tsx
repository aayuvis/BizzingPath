import { Page } from "@/components/shell/Page";
import { CultureView } from "@/components/culture/CultureView";

export const metadata = { title: "Get the reference" };

export default function ReferenceScreen() {
  return (
    <Page title="Get the reference">
      <CultureView />
    </Page>
  );
}
