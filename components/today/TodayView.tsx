"use client";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { FeedHero } from "@/components/feed/FeedHero";
import { daysPlayed, EMPTY_FEED, type FeedFilm, type FeedLog } from "@/lib/feed";
import { useKey } from "@/lib/lesson/state";
import { useProfile } from "@/lib/profile";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";
import { Next } from "./Next";
import { SkillsCard } from "./Skills";

/** First visit: find the start first. Skipping is remembered. */
function useStartGate(): boolean {
  const router = useRouter();
  const profile = useProfile();
  const skip = useKey<number>("bp_skip", 0);
  const go = profile === null && skip === 0;
  useEffect(() => {
    if (go) router.replace("/start");
  }, [go, router]);
  return profile !== undefined && skip !== null && !go;
}

/** Three things, and no more: the cards, the six skills, and one next step. Everything else has a home in another tab. */
export function TodayView({ photo, films }: { photo: ReactNode; films: FeedFilm[] }) {
  const open = useStartGate();
  const s = usePath();
  const feed = useKey<FeedLog>("bp_feed", EMPTY_FEED);
  if (!open || !s.ready)
    return "error" in s && s.error ? <p className="text-ink-muted">Couldn’t load your lessons ({s.error}). Check your connection and reload.</p> : <div className="min-h-[80dvh]" aria-busy="true" />;
  const day = dayNumber(), items = s.path.map((p) => p.itemId);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr] lg:items-start">
      <FeedHero path={s.path} day={day} films={films} />
      <div className="flex min-w-0 flex-col gap-4">
        <SkillsCard items={items} day={day} />
        <Next path={s.path} at={s.at} day={day} days={daysPlayed(feed)} photo={photo} />
      </div>
    </div>
  );
}
