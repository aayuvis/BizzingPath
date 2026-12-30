import { HIDDEN } from "@/lib/ld";
import { COACH } from "@/components/coach/nav";
import { Rehearsals } from "@/components/coach/Rehearsals";
import { Photo } from "@/components/shell/Hero";
import { Page } from "@/components/shell/Page";
import { SubNav } from "@/components/shell/SubNav";

export const metadata = { title: "Rehearsals", robots: HIDDEN };

export default function CoachScreen() {
  return (
    <Page title="Coach">
      <SubNav label="Coach" items={COACH} at="/coach/rehearsals" />
      <Rehearsals photo={<Photo name="photo-practice" className="lg:object-[50%_18%]" />} />
    </Page>
  );
}
