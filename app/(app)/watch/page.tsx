import { films, toons } from "@/lib/films";
import { WatchView } from "@/components/watch/WatchView";

export const metadata = { title: "Watch" };

export default function WatchScreen() {
  return <WatchView films={films()} toons={toons()} />;
}
