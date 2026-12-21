import { notFound } from "next/navigation";
import { SessionRoute } from "@/components/session/SessionRoute";
import { MOMENTS, MOMENT_META, type Moment } from "@/lib/sessions/compose";

export const dynamicParams = false;

export function generateStaticParams() {
  return MOMENTS.map((moment) => ({ moment }));
}

export async function generateMetadata({ params }: { params: Promise<{ moment: string }> }) {
  const { moment } = await params;
  return { title: MOMENT_META[moment as Moment]?.label ?? "Session" };
}

export default async function SessionPage({ params }: { params: Promise<{ moment: string }> }) {
  const { moment } = await params;
  if (!(MOMENTS as readonly string[]).includes(moment)) notFound();
  return <SessionRoute moment={moment as Moment} />;
}
