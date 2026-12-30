import { HIDDEN } from "@/lib/ld";
import { Page } from "@/components/shell/Page";
import { feedFilms } from "@/lib/films";
import { TodayView } from "@/components/today/TodayView";

export const metadata = { title: "Today", robots: HIDDEN };

/** The lesson, the cards, the six skills. */
export default function Today() {
  return (
    <Page>
      <TodayView films={feedFilms()} />
    </Page>
  );
}
