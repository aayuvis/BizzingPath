"use client";
import Link from "next/link";
import { ArrowUp, CalendarPlus } from "lucide-react";
import { asset } from "@/lib/base";
import type { LessonPack } from "@/lib/content/schemas";
import { daysPlayed, EMPTY_FEED, ROUND, ROUNDS, type Card, type FeedFilm, type FeedLog } from "@/lib/feed";
import { saveLoop, useKey } from "@/lib/lesson/state";
import { GOAL, NO_LOOP, type Loop } from "@/lib/skills";
import { buttonClass } from "@/components/ui/Button";
import { Edge } from "./Edge";
import { useFeed } from "./useFeed";

/** The first thing on Today: the way into the cards, with the picture that is next on top of the pile. */
export function FeedHero({ path, day, films }: { path: LessonPack[]; day: number; films: FeedFilm[] }) {
  const { cards, today, done, more } = useFeed(path, films, day);
  if (!cards || !today) return <section className="min-h-[430px] rounded-[26px] bg-surface" aria-busy="true" />;
  const over = today.at >= ROUND;
  const full = over && today.rounds.length >= ROUNDS;
  if (over)
    return (
      <section className="relative rounded-[26px] bg-surface p-7">
        <Edge ids={cards.map((c) => c.id)} marks={today.marks} at={today.at} radius={22} />
        <div className="mb-5 flex items-end justify-between gap-4">
          <h1 className="text-[2.4rem]">{full ? "That’s all for today" : "Done. Want more?"}</h1>
          <p className="stat text-[3.4rem] text-accent" aria-label={`${done} cards today`}>{done}</p>
        </div>
        <DaysIn />
        {!full && <Link href="/daily" onClick={more} className={buttonClass("secondary", "mt-6 w-full")}>12 more</Link>}
        <Remind />
      </section>
    );
  const film = cards.slice(today.at).concat(cards).find((c) => c.kind === "clip" || c.kind === "film") as (Card & { film: FeedFilm }) | undefined;
  return (
    <section className="relative px-3 pt-5 lg:px-5">
      <span aria-hidden className="absolute inset-x-10 top-0 h-20 rounded-[24px] bg-accent" />
      <span aria-hidden className="absolute inset-x-6 top-2.5 h-20 rounded-[25px] bg-ink" />
      <Link href="/daily" className="group relative isolate -mx-3 flex h-[min(520px,62dvh)] flex-col justify-end overflow-hidden rounded-[26px] bg-surface p-6 lg:-mx-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {film && <img src={asset(`/watch/img/${film.film.poster}.webp`)} alt="" className="absolute inset-x-0 top-0 -z-10 h-[calc(100%-150px)] w-full object-cover object-[50%_66%] transition-transform duration-700 group-hover:scale-105" />}
        <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night from-[165px] to-transparent to-[270px]" />
        <span className="flex items-end justify-between gap-4">
          <span>
            <h1 className="text-[4.4rem] !leading-[0.85]">Swipe</h1>
            <span className="mt-2 block font-semibold">{today.at ? `Card ${today.at + 1} of ${ROUND}` : "12 cards, 4 minutes."}</span>
          </span>
        </span>
        <span className={buttonClass("primary", "mt-5 w-full")}>{today.at ? "Carry on" : "Start"}<ArrowUp size={20} aria-hidden className="ml-2" /></span>
      </Link>
    </section>
  );
}

/** The days they came, up to twenty-one. Not days in a row: a day away leaves no gap to look at. */
export function DaysIn() {
  const n = daysPlayed(useKey<FeedLog>("bp_feed", EMPTY_FEED));
  if (n > GOAL) return <p className="text-[1.1rem] font-semibold">Day {n}.</p>;
  return (
    <div>
      <p className="mb-2 font-semibold">Day {n} of {GOAL}</p>
      <div aria-hidden className="flex gap-1">{Array.from({ length: GOAL }, (_, i) => <span key={i} className={`h-3 flex-1 rounded-[3px] ${i < n ? "bg-accent" : "bg-surface-muted"}`} />)}</div>
    </div>
  );
}

/** Offered in the first days only, and gone once tapped. A plain calendar file: nothing is sent, nobody signs up. */
function Remind() {
  const loop = useKey<Loop>("bp_loop", NO_LOOP), n = daysPlayed(useKey<FeedLog>("bp_feed", EMPTY_FEED));
  if (!loop || loop.cal || n > 3) return null;
  return <a href={asset("/remind.ics")} onClick={() => saveLoop((l) => ({ ...l, cal: 1 }))} className="mt-4 flex min-h-12 items-center gap-3 font-semibold hover:underline underline-offset-4"><CalendarPlus size={20} aria-hidden className="text-accent" />Put it in my calendar, 8 every morning</a>;
}
