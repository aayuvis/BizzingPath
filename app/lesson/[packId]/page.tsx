import { LessonPlayer } from "@/components/lesson/LessonPlayer";
import { LEVEL_LABEL, loadFramework, loadJourneyPacks, loadPack, loadPath } from "@/lib/content/load";
import { films, toons } from "@/lib/films";
import { videosFor } from "@/lib/watch";
import { HIDDEN } from "@/lib/ld";
import { LENSES } from "@/lib/content/schemas";

export const dynamicParams = false;

/** One static page per live lesson (every lens, and the journeys). */
export function generateStaticParams() {
  return [...LENSES.flatMap((l) => loadPath(l)), ...loadJourneyPacks()].map((p) => ({ packId: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ packId: string }> }) {
  return { title: loadPack((await params).packId)?.title ?? "Lesson", robots: HIDDEN };
}

export default async function LessonPage({ params }: { params: Promise<{ packId: string }> }) {
  const pack = loadPack((await params).packId)!;
  const item = loadFramework().items.find((x) => x.id === pack.itemId);
  return (
    <LessonPlayer
      pack={pack}
      videos={{ films: videosFor(pack.itemId, films()), toons: videosFor(pack.itemId, toons()) }}
      meta={{
        itemNoun: item?.itemNoun ?? "Lesson",
        levelLabel: LEVEL_LABEL[pack.level],
      }}
    />
  );
}
