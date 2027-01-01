"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { FeedHero } from "@/components/feed/FeedHero";
import { daysPlayed, EMPTY_FEED, type FeedFilm, type FeedLog } from "@/lib/feed";
import { useKey } from "@/lib/lesson/state";
import { useProfile } from "@/lib/profile";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";
import { Pressing, TheLesson } from "./Next";
import { ScoreCard, TodayRing } from "@/components/score/ScoreCard";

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

/** Four things, and no more: today's ring; the lesson; the cards that go with it; the score with its six skills. On a phone in that order, so the lesson starts above the fold. On a wider screen in two columns that end together, in one screen: the lesson and the cards take whatever room is left, so no card is stretched and no gap is left. Anything that can't wait joins them only while it can't. */
export function TodayView({ films }: { films: FeedFilm[] }) {
  const open = useStartGate();
  const s = usePath();
  const feed = useKey<FeedLog>("bp_feed", EMPTY_FEED);
  if (!open || !s.ready)
    return "error" in s && s.error ? <p className="text-ink-muted">Couldn’t load your lessons ({s.error}). Check your connection and reload.</p> : <div className="min-h-[80dvh]" aria-busy="true" />;
  const day = dayNumber();
  return (
    <div className="grid grid-cols-1 gap-4 lg:min-h-[min(900px,calc(100dvh-5rem))] lg:grid-cols-[1.4fr_1fr]">
      <div className="min-w-0 max-lg:contents lg:flex lg:flex-col lg:gap-4">
        <TodayRing day={day} />
        <div className="min-w-0 max-lg:order-1 lg:grid lg:flex-1"><TheLesson path={s.path} at={s.at} day={day} /></div>
      </div>
      <div className="min-w-0 max-lg:contents lg:flex lg:flex-col lg:gap-4">
        <div className="min-w-0 max-lg:order-3"><ScoreCard items={s.path.map((p) => p.itemId)} day={day} /></div>
        <div className="empty:hidden"><Pressing day={day} days={daysPlayed(feed)} /></div>
        <div className="min-w-0 max-lg:order-2 lg:grid lg:flex-1"><FeedHero path={s.path} day={day} films={films} lesson={s.path.find((p) => p.id === s.at.packId)!.itemId} /></div>
      </div>
    </div>
  );
}
