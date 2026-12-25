import { AccentView } from "@/components/accent/AccentView";
import { Page } from "@/components/shell/Page";
import { SubNav } from "@/components/shell/SubNav";
import { Photo } from "@/components/shell/Hero";

export const metadata = { title: "Americanize your English" };

const SPEAK = [["/accent", "Accent"], ["/reference?tab=better", "Say it better"], ["/reference?tab=fast", "Fast talk"], ["/reference", "Sayings"], ["/reference?tab=talk", "Small talk"], ["/reference?tab=sports", "Sports"], ["/reference?tab=pop", "Pop culture"], ["/reference?tab=avoid", "Don’t ask"]] as const;

export default function AccentScreen() {
  return (
    <Page title="Speak">
      <SubNav label="Speak" items={SPEAK} at="/accent" />
      <AccentView photo={<Photo name="photo-accent" className="max-lg:!h-[78%] object-[60%_8%] lg:!left-auto lg:!w-1/2 lg:object-[50%_22%] lg:[mask-image:linear-gradient(90deg,transparent,#000_45%)]" />} />
    </Page>
  );
}
