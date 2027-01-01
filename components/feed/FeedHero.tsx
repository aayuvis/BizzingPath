"use client";
import Link from "next/link";
import { ArrowUp, CalendarPlus } from "lucide-react";
import { APP, asset } from "@/lib/base";
import type { LessonPack } from "@/lib/content/schemas";
import { daysPlayed, EMPTY_FEED, ROUND, ROUNDS, type Card, type FeedFilm, type FeedLog } from "@/lib/feed";
import { saveLoop, useKey } from "@/lib/lesson/state";
import { AXES } from "@/lib/onboarding/config";
import { axisOf, GOAL, lessonItem, NO_LOOP, type Loop } from "@/lib/skills";
import { AppRemind } from "@/components/me/AppRemind";
import { useReminder } from "@/lib/native";
import { buttonClass } from "@/components/ui/Button";
import { Edge } from "./Edge";
import { useFeed } from "./useFeed";

/** The way into the cards, and what they are about today. */
export function FeedHero({ path, day, films, lesson }: { path: LessonPack[]; day: number; films: FeedFilm[]; lesson: string }) {
  const { cards, today, done, more } = useFeed(path, films, day, lesson);
  if (!cards || !today) return <section className="min-h-[270px] rounded-[26px] bg-surface" aria-busy="true" />;
  const over = today.at >= ROUND;
  const full = over && today.rounds.length >= ROUNDS;
  if (over)
    return (
      <section className="relative rounded-[26px] bg-surface p-7 lg:flex lg:flex-col lg:justify-center">
        <Edge ids={cards.map((c) => c.id)} marks={today.marks} at={today.at} radius={22} />
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 className="text-[2.2rem]">{full ? "That’s all for today" : "Done. Want more?"}</h2>
          <p className="stat text-[3.4rem] text-accent" aria-label={`${done} cards today`}>{done}</p>
        </div>
        <DaysIn />
        {!full && <Link href="/daily" onClick={more} className={buttonClass("secondary", "mt-6 w-full")}>12 more</Link>}
        <Remind />
      </section>
    );
  const film = cards.slice(today.at).concat(cards).find((c) => c.kind === "clip" || c.kind === "film") as (Card & { film: FeedFilm }) | undefined;
  return (
    <section className="relative px-3 pt-5 lg:flex lg:flex-col">
      <span aria-hidden className="absolute inset-x-10 top-0 h-20 rounded-[24px] bg-accent" />
      <span aria-hidden className="absolute inset-x-6 top-2.5 h-20 rounded-[25px] bg-ink" />
      <Link href="/daily" className="group relative isolate -mx-3 flex min-h-[250px] flex-col justify-end lg:flex-1 overflow-hidden rounded-[26px] bg-surface p-5 lg:p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {film && <img src={asset(`/watch/img/${film.film.poster}.webp`)} alt="" className="absolute inset-y-0 right-0 -z-10 h-full w-[44%] object-cover object-[50%_40%] transition-transform duration-700 group-hover:scale-105" />}
        <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-surface from-56% to-transparent to-80%" />
        <h2 className="text-[3.2rem] !leading-[0.85]">Swipe</h2>
        <span className="mt-3 block max-w-[60%] text-[1.1rem] font-semibold leading-snug">{today.at ? `Card ${today.at + 1} of ${ROUND}` : aboutOf(cards)}</span>
        <span className={buttonClass("secondary", "mt-4 self-start")}>{today.at ? "Carry on" : `${ROUND} cards · 4 min`}<ArrowUp size={20} aria-hidden className="ml-2" /></span>
      </Link>
    </section>
  );
}

/** What this round is about, read off its own cards: the day's lesson and the skills it works on most. */
function aboutOf(cards: Card[]): string {
  const many = (xs: string[]) => [...new Set(xs)].map((x) => [x, xs.filter((y) => y === x).length] as const).sort((a, b) => b[1] - a[1]);
  const moves = cards.filter((c) => c.id.startsWith("move:"));
  const lesson = many(moves.flatMap((c) => ("tag" in c ? [c.tag] : []))).find(([, n]) => n > 1)?.[0];
  const skills = many(moves.filter((c) => !("tag" in c) || c.tag !== lesson).flatMap((c) => axisOf(lessonItem(c.id)) ?? [])).slice(0, 2).map(([id]) => AXES.find((a) => a.id === id)!.label.toLowerCase());
  return `${lesson ? `“${lesson}”, plus` : "For"} your ${skills.join(" and ")}.`;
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
  const set = useReminder();
  if (!loop || loop.cal || n > 3) return null;
  if (APP) return set ? null : <div className="mt-6"><p className="mb-2 font-semibold">Same time tomorrow?</p><AppRemind /></div>;
  return <a href={asset("/remind.ics")} onClick={() => saveLoop((l) => ({ ...l, cal: 1 }))} className="mt-4 flex min-h-12 items-center gap-3 font-semibold hover:underline underline-offset-4"><CalendarPlus size={20} aria-hidden className="text-accent" />Put it in my calendar, 8 every morning</a>;
}
