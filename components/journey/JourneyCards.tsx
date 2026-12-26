"use client";
import Link from "next/link";
import { asset } from "@/lib/base";
import { JOURNEYS, journeyById, journeyPackId, nextIn } from "@/lib/journeys";
import { buttonClass } from "@/components/ui/Button";
import { useAdded, useDone, useJourneyPacks } from "./useJourneys";

/** The journeys, on Path. Anyone can take any of them; nobody is asked who they are. */
export function JourneyCards() {
  const done = useDone();
  return (
    <section aria-labelledby="journeys">
      <h2 id="journeys" className="mb-3 text-[1.7rem]">Journeys</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {JOURNEYS.journeys.map((j) => {
          const n = j.lessons.filter((x) => done(journeyPackId(x))).length;
          return (
            <li key={j.id}>
              <Link href={`/journeys/${j.id}`} className="group relative isolate flex min-h-[210px] flex-col justify-end overflow-hidden rounded-card bg-surface p-5 sm:min-h-[300px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset(`/art/scene-${j.cover}.webp`)} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_25%] transition-transform duration-500 group-hover:scale-105" />
                <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-bg via-bg/60 via-40% to-transparent" />
                <span className="font-display text-[1.7rem] font-bold uppercase leading-[0.95]">{j.title}</span>
                <span className="tag mt-2 text-ink">{n ? `${n} of ${j.lessons.length} done` : `${j.lessons.length} lessons`}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The next lesson of the journey someone added, if they added one. */
export function useNextInJourney() {
  const added = useAdded() ?? [];
  const done = useDone();
  const packs = useJourneyPacks(added.length > 0);
  return added.flatMap((id) => {
    const j = journeyById(id);
    const item = j && nextIn(j, done);
    const pack = item ? packs.find((p) => p.itemId === item) : undefined;
    return j && pack ? [{ j, pack }] : [];
  })[0];
}
export function JourneyNext() {
  const next = useNextInJourney();
  if (!next) return null;
  const { j, pack } = next;
  return (
    <section className="relative isolate flex min-h-[380px] flex-col justify-end overflow-hidden rounded-card bg-surface p-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/art/scene-${pack.itemId}.webp`)} alt="" loading="lazy" className="absolute inset-x-0 top-0 -z-10 h-[88%] w-full object-cover object-[50%_10%]" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-bg via-bg/65 via-50% to-transparent" />
      <Link href={`/journeys/${j.id}`} className="tag mb-2 self-start text-accent hover:underline underline-offset-4">{j.title} · {j.lessons.indexOf(pack.itemId) + 1} of {j.lessons.length}</Link>
      <h2 className="text-[2rem] !leading-[0.95]">{pack.title}</h2>
      <Link href={`/lesson/${pack.id}`} className={buttonClass("secondary", "mt-4 w-full")}>Start</Link>
    </section>
  );
}
