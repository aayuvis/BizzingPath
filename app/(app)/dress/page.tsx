import { DressView } from "@/components/dress/DressView";
import { Page } from "@/components/shell/Page";
import { film } from "@/lib/films";

export const metadata = { title: "Dress sharp" };

export default function DressScreen() {
  return (
    <Page>
      <DressView film={film("dress-sharp")} />
    </Page>
  );
}
