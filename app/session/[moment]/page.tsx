import { Suspense } from "react";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { SessionPlayer } from "@/components/session/SessionPlayer";
import { DrivePlayer } from "@/components/session/DrivePlayer";
import { loadPath } from "@/lib/content/load";
import { currentLens } from "@/lib/prefs";
import { currentPosition } from "@/lib/progress";
import { compose, MOMENTS, MOMENT_META, type Moment } from "@/lib/sessions/compose";
import { advance } from "@/lib/sessions/advance";
import { buildScript } from "@/lib/sessions/drive";
import { dayNumber } from "@/lib/today";
import type { LessonPack } from "@/lib/content/schemas";

export async function generateMetadata({ params }: { params: Promise<{ moment: string }> }) {
  const { moment } = await params;
  return { title: MOMENT_META[moment as Moment]?.label ?? "Session" };
}

export function generateStaticParams() {
  return MOMENTS.map((moment) => ({ moment }));
}

export default function SessionPage({ params }: { params: Promise<{ moment: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
      <Session params={params} />
    </Suspense>
  );
}

async function Session({ params }: { params: Promise<{ moment: string }> }) {
  const { moment } = await params;
  if (!(MOMENTS as readonly string[]).includes(moment)) notFound();
  const m = moment as Moment;
  await io();
  const path = loadPath(await currentLens());
  const at = await currentPosition(path);
  const session = compose(m, path, at, dayNumber());
  const packs: Record<string, LessonPack> = Object.fromEntries(session.packIds.map((id) => [id, path.find((p) => p.id === id)!]));
  const next = advance(session, path, at);
  if (m === "drive") {
    const titles = Object.fromEntries(session.packIds.map((id) => [id, packs[id].title]));
    return <DrivePlayer lines={buildScript(session, packs)} titles={titles} next={next} />;
  }
  return <SessionPlayer session={session} packs={packs} next={next} />;
}
