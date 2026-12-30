import { HIDDEN } from "@/lib/ld";
import { UsView } from "@/components/course/UsView";
import { SPEAK } from "@/components/course/nav";
import { Page } from "@/components/shell/Page";
import { SubNav } from "@/components/shell/SubNav";
import { Photo } from "@/components/shell/Hero";

export const metadata = { title: "Speak like it’s from here", robots: HIDDEN };

export default function AmericanismsScreen() {
  return (
    <Page title="Speak">
      <SubNav label="Speak" items={SPEAK} at="/americanisms" />
      <UsView photo={<Photo name="scene-0.5" className="max-lg:!h-[70%] object-[50%_15%] lg:!left-auto lg:!w-1/2 lg:object-[50%_22%] lg:[mask-image:linear-gradient(90deg,transparent,#000_45%)]" />} />
    </Page>
  );
}
