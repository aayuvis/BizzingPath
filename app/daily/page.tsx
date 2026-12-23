import { Feed } from "@/components/feed/Feed";
import { feedFilms } from "@/lib/films";

export const metadata = { title: "Your 4 minutes" };

export default function DailyPage() {
  return <Feed films={feedFilms()} />;
}
