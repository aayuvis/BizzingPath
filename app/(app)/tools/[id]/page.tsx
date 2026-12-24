import { Page } from "@/components/shell/Page";
import { ToolView } from "@/components/tools/ToolView";
import { loadJourneyPacks, loadPath } from "@/lib/content/load";
import { toolById, TOOLS } from "@/lib/tools";

export const dynamicParams = false;
export const generateStaticParams = () => TOOLS.map((t) => ({ id: t.id }));
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: toolById((await params).id)?.title };
}

export default async function ToolScreen({ params }: { params: Promise<{ id: string }> }) {
  const t = toolById((await params).id)!;
  // The American version of each lesson where there is one: it reads the same whoever you are.
  const packs = [...loadPath("US"), ...loadJourneyPacks()];
  const lessons = t.items.flatMap((i) => packs.filter((p) => p.itemId === i)).slice(0, 3).map((p) => ({ href: `/lesson/${p.id}`, title: p.title }));
  return <Page><ToolView tool={t} lessons={lessons} /></Page>;
}
