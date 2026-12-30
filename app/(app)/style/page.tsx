import { HIDDEN } from "@/lib/ld";
import { Page } from "@/components/shell/Page";
import { StyleView } from "@/components/style/StyleView";

export const metadata = { title: "Your work style", robots: HIDDEN };

export default function StyleScreen() {
  return (
    <Page>
      <StyleView />
    </Page>
  );
}
