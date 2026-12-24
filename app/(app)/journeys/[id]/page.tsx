import { JourneyView } from "@/components/journey/JourneyView";
import { Page } from "@/components/shell/Page";
import { loadJourneyPacks } from "@/lib/content/load";
import { JOURNEYS, journeyById } from "@/lib/journeys";

export const dynamicParams = false;
export const generateStaticParams = () => JOURNEYS.journeys.map((j) => ({ id: j.id }));
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: journeyById((await params).id)?.title };
}

export default async function JourneyScreen({ params }: { params: Promise<{ id: string }> }) {
  const j = journeyById((await params).id)!;
  const titles = Object.fromEntries(loadJourneyPacks().filter((p) => j.lessons.includes(p.itemId)).map((p) => [p.itemId, p.title]));
  return <Page><JourneyView journey={j} titles={titles} /></Page>;
}
