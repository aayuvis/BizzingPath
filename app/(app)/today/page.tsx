import { Page } from "@/components/shell/Page";
import { Photo } from "@/components/shell/Hero";
import { TodayView } from "@/components/today/TodayView";

export const metadata = { title: "Today" };

/** The next lesson, a session for the minutes you have, what's due at work, and your map. */
export default function Today() {
  return (
    <Page>
      <TodayView photo={<Photo name="photo-today" className="object-[70%_20%]" />} />
    </Page>
  );
}
