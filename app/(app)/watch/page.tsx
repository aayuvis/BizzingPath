import { HIDDEN } from "@/lib/ld";
import type { Lens } from "@/lib/content/schemas";
import { LENSES } from "@/lib/content/schemas";
import { loadPath } from "@/lib/content/load";
import { films, toons } from "@/lib/films";
import { WatchView } from "@/components/watch/WatchView";

export const metadata = { title: "Videos", robots: HIDDEN };

export default function WatchScreen() {
  const packs = Object.fromEntries(LENSES.map((l) => [l, Object.fromEntries(loadPath(l).map((p) => [p.itemId, [p.id, p.title]]))])) as Record<Lens, Record<string, [string, string]>>;
  return <WatchView films={films()} toons={toons()} packs={packs} />;
}
