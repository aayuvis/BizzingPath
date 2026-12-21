import { Page } from "@/components/shell/Page";
import { MeView } from "@/components/me/MeView";

export const metadata = { title: "Me" };

export default function MeScreen() {
  return (
    <Page title="Me">
      <MeView />
    </Page>
  );
}
