import { HIDDEN } from "@/lib/ld";
import { Feed } from "@/components/feed/Feed";
import { feedFilms } from "@/lib/films";

export const metadata = { title: "Swipe", robots: HIDDEN };

export default function DailyPage() {
  return <Feed films={feedFilms()} />;
}
