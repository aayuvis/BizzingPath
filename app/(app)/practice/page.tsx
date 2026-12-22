import { Page } from "@/components/shell/Page";
import { Photo } from "@/components/shell/Hero";
import { PracticeView } from "@/components/practice/PracticeView";

export const metadata = { title: "Practice" };

export default function PracticeScreen() {
  return (
    <Page title="Practice">
      <PracticeView photo={<Photo name="photo-practice" className="lg:object-[50%_18%]" />} />
    </Page>
  );
}
