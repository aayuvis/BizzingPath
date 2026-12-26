import { Page } from "@/components/shell/Page";
import { Photo } from "@/components/shell/Hero";
import { feedFilms } from "@/lib/films";
import { TodayView } from "@/components/today/TodayView";

export const metadata = { title: "Today" };

/** The cards, the six skills, one next step. */
export default function Today() {
  return (
    <Page>
      <TodayView films={feedFilms()} photo={<Photo name="photo-today" className="object-[70%_20%]" />} />
    </Page>
  );
}
