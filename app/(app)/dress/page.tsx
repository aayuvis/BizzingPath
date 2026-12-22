import { DressView } from "@/components/dress/DressView";
import { Page } from "@/components/shell/Page";
import { films } from "@/lib/films";

export const metadata = { title: "Dress sharp" };

export default function DressScreen() {
  return (
    <Page>
      <DressView film={films().find((f) => f.id === "dress-sharp")!} />
    </Page>
  );
}
