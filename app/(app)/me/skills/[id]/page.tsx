import { SkillView } from "@/components/score/SkillView";
import { Page } from "@/components/shell/Page";
import { toons } from "@/lib/films";
import { AXES, type AxisId } from "@/lib/onboarding/config";

export const dynamicParams = false;
export const generateStaticParams = () => AXES.map((a) => ({ id: a.id }));
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: AXES.find((a) => a.id === id)?.label };
}

export default async function SkillScreen({ params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id as AxisId;
  return <Page><SkillView id={id} film={toons().find((t) => t.skill === id)} /></Page>;
}
