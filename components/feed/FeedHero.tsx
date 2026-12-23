"use client";
import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { asset } from "@/lib/base";
import type { LessonPack } from "@/lib/content/schemas";
import { cardsDone, ROUND, ROUNDS, type Card, type FeedFilm, type FeedLog } from "@/lib/feed";
import { useKey } from "@/lib/lesson/state";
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
        <FeedWeek day={day} />
        {!full && <Link href="/daily" onClick={more} className={buttonClass("secondary", "mt-5 w-full")}>12 more</Link>}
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
            <span className="mt-2 block font-semibold">{today.at ? `Card ${today.at + 1} of ${ROUND}` : "Videos, words, quick questions. 12 cards, 4 minutes."}</span>
          </span>
        </span>
        <span className={buttonClass("primary", "mt-5 w-full")}>{today.at ? "Carry on" : "Start"}<ArrowUp size={20} aria-hidden className="ml-2" /></span>
      </Link>
    </section>
  );
}

/** Seven days, each as tall as the cards played. An empty day is just empty. */
export function FeedWeek({ day }: { day: number }) {
  const log = useKey<FeedLog>("bp_feed", { seen: [], missed: {}, days: {} });
  return (
    <ol className="flex items-end gap-2" aria-label="Your last seven days">
      {Array.from({ length: 7 }, (_, i) => day - 6 + i).map((d) => {
        const n = cardsDone(log?.days[d]);
        return (
          <li key={d} className="flex-1 text-center" aria-label={n ? `${n} cards` : "Not played"}>
            <div className="flex h-12 items-end overflow-hidden rounded-[6px] bg-surface-muted"><span className="w-full bg-accent" style={{ height: `${(n / (ROUND * ROUNDS)) * 100}%` }} /></div>
            <span aria-hidden className={`mt-1 block text-[0.68rem] font-bold ${d === day ? "text-accent" : "text-ink-muted"}`}>{"SMTWTFS"[(((d + 4) % 7) + 7) % 7]}</span>
          </li>
        );
      })}
    </ol>
  );
}
