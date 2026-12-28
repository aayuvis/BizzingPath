import { RepsView } from "@/components/me/RepsView";
import { Page } from "@/components/shell/Page";

export const metadata = { title: "Your reps" };

export default function RepsScreen() {
  return (
    <Page title="Your reps">
      <RepsView />
    </Page>
  );
}
