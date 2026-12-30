import { HIDDEN } from "@/lib/ld";
import { Page } from "@/components/shell/Page";
import { MeView } from "@/components/me/MeView";

export const metadata = { title: "Me", robots: HIDDEN };

export default function MeScreen() {
  return (
    <Page title="Me">
      <MeView />
    </Page>
  );
}
