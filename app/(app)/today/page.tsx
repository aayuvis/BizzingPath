import { Page } from "@/components/shell/Page";
import { Photo } from "@/components/shell/Hero";
import { feedFilms, films } from "@/lib/films";
import { WatchCard } from "@/components/watch/WatchCard";
import { UsedIt } from "@/components/watch/UsedIt";
import { TodayView } from "@/components/today/TodayView";

export const metadata = { title: "Today" };

/** The next lesson, a session for the minutes you have, what's due at work, and your map. */
export default function Today() {
  const list = films().map(({ id, n, title, line, poster, dur }) => ({ id, n, title, line, poster: poster!, dur }));
  return (
    <Page>
      <TodayView films={feedFilms()} film={<><UsedIt films={list} /><WatchCard films={list} /></>} photo={<Photo name="photo-today" className="object-[70%_20%]" />} />
    </Page>
  );
}
