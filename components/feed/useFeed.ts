"use client";
import { useEffect, useMemo } from "react";
import type { LessonPack } from "@/lib/content/schemas";
import { poolFor } from "@/lib/daily";
import { cardsDone, deal, EMPTY_FEED, indexOf, poolsOf, DECKS, deckPools, REF, refPools, type Card, type DeckId, type FeedFilm, type FeedLog, type Pool, type Pools } from "@/lib/feed";
import { saveFeed, useKey, type FeedKey } from "@/lib/lesson/state";
import { useRung } from "@/lib/profile";

/** Today's rounds for this person, dealt on first sight and kept on the device. */
export function useFeed(path: LessonPack[] | null, films: FeedFilm[], day: number) {
  const rung = useRung();
  const pools = useMemo(() => (path ? poolsOf(poolFor(path, rung), films) : null), [path, films, rung]);
  return useDeck("bp_feed", pools, day);
}

const CARDS = refPools();
/** "Get the reference", dealt the same way from its own cards and kept in its own place. */
export const useRefCards = (day: number) => useDeck("bp_ref", CARDS, day, REF);

/** A tab's own round (lib/feed.ts DECKS). `path` is needed by the Coach's cards only. */
export function useDeckCards(id: DeckId, path: LessonPack[] | null, films: FeedFilm[], day: number) {
  const rung = useRung();
  const pools = useMemo(() => (path ? deckPools(id, id === "coach" ? poolFor(path, rung) : [], films) : null), [id, path, films, rung]);
  return useDeck(DECKS[id].key, pools, day, DECKS[id].plan);
}

function useDeck(key: FeedKey, pools: Pools | null, day: number, plan?: readonly Pool[]) {
  const log = useKey<FeedLog>(key, EMPTY_FEED);
  const index = useMemo(() => (pools ? indexOf(pools) : null), [pools]);
  const today = log?.days[day];
  const round = today?.rounds[today.rounds.length - 1];
  // A new country or level: the cards dealt before are not in this person's set any more.
  const stale = !!round && !!index && round.some((id) => !index.has(id));
  useEffect(() => {
    if (!log || !pools) return;
    if (stale) saveFeed((l) => { const d = l.days[day]; return deal({ ...l, days: { ...l.days, [day]: { ...d, rounds: d.rounds.slice(0, -1) } } }, day, pools, plan); }, key);
    else if (!round) saveFeed((l) => deal(l, day, pools, plan), key);
  }, [log, pools, round, stale, day, key, plan]);
  const cards = useMemo(() => (round && index && !stale ? round.map((id) => index.get(id) as Card) : null), [round, index, stale]);
  return { cards, today, done: cardsDone(today), more: () => pools && saveFeed((l) => deal(l, day, pools, plan), key) };
}
