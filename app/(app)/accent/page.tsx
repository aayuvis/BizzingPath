import { HIDDEN } from "@/lib/ld";
import { AccentView } from "@/components/accent/AccentView";
import { SPEAK } from "@/components/course/nav";
import { Page } from "@/components/shell/Page";
import { SubNav } from "@/components/shell/SubNav";
import { Photo } from "@/components/shell/Hero";

export const metadata = { title: "Pronounce better", robots: HIDDEN };

export default function AccentScreen() {
  return (
    <Page title="Speak">
      <SubNav label="Speak" items={SPEAK} at="/accent" />
      <AccentView photo={<Photo name="photo-accent" className="max-lg:!h-[78%] object-[60%_8%] lg:!left-auto lg:!w-1/2 lg:object-[50%_22%] lg:[mask-image:linear-gradient(90deg,transparent,#000_45%)]" />} />
    </Page>
  );
}
