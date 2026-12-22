import { AccentView } from "@/components/accent/AccentView";
import { Page } from "@/components/shell/Page";
import { Photo } from "@/components/shell/Hero";

export const metadata = { title: "Americanize your English" };

export default function AccentScreen() {
  return (
    <Page>
      <AccentView photo={<Photo name="photo-accent" className="max-lg:!h-[78%] object-[60%_8%] lg:!left-auto lg:!w-1/2 lg:object-[50%_22%] lg:[mask-image:linear-gradient(90deg,transparent,#000_45%)]" />} />
    </Page>
  );
}
