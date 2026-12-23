"use client";
import { useEffect, useMemo } from "react";
import type { LessonPack } from "@/lib/content/schemas";
import { poolFor } from "@/lib/daily";
import { cardsDone, deal, EMPTY_FEED, indexOf, poolsOf, type Card, type FeedFilm, type FeedLog } from "@/lib/feed";
import { saveFeed, useKey } from "@/lib/lesson/state";
import { useRung } from "@/lib/profile";

/** Today's rounds for this person, dealt on first sight and kept on the device. */
export function useFeed(path: LessonPack[] | null, films: FeedFilm[], day: number) {
  const rung = useRung();
  const log = useKey<FeedLog>("bp_feed", EMPTY_FEED);
  const pools = useMemo(() => (path ? poolsOf(poolFor(path, rung), films) : null), [path, films, rung]);
  const index = useMemo(() => (pools ? indexOf(pools) : null), [pools]);
  const today = log?.days[day];
  const round = today?.rounds[today.rounds.length - 1];
  // A new country or level: the cards dealt before are not in this person's set any more.
  const stale = !!round && !!index && round.some((id) => !index.has(id));
  useEffect(() => {
    if (!log || !pools) return;
    if (stale) saveFeed((l) => { const d = l.days[day]; return deal({ ...l, days: { ...l.days, [day]: { ...d, rounds: d.rounds.slice(0, -1) } } }, day, pools); });
    else if (!round) saveFeed((l) => deal(l, day, pools));
  }, [log, pools, round, stale, day]);
  const cards = useMemo(() => (round && index && !stale ? round.map((id) => index.get(id) as Card) : null), [round, index, stale]);
  return { cards, today, done: cardsDone(today), more: () => pools && saveFeed((l) => deal(l, day, pools)) };
}
