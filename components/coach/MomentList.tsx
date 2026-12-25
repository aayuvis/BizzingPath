"use client";
import Link from "next/link";
import { useState } from "react";
import { asset } from "@/lib/base";
import { current, dayName, isOver, momentOf, GROUPS, MOMENTS, NO_ENTRIES, open, type Entry } from "@/lib/coach/moments";
import { useKey } from "@/lib/lesson/state";
import { dayNumber } from "@/lib/today";
import { After } from "./bits";

const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
export function MomentList() {
  const all = useKey<Entry[]>("bp_moments", NO_ENTRIES);
  const [today] = useState(() => dayNumber());
  if (!all) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const over = open(all).find((e) => isOver(e, today));
  return (
    <>
      {over && <div className="mb-8"><After key={over.id + over.at} m={momentOf(over.id)!} e={over} today={today} /></div>}
      <h2 className="mb-5 max-w-[16ch] text-[2.5rem] !leading-[0.92] lg:max-w-none lg:text-[3.4rem]">What’s coming up?</h2>
      {GROUPS.map((g) => (
      <section key={g} aria-label={g} className="mb-9">
      <h3 className="mb-3 font-display text-[1.6rem] font-bold uppercase leading-none">{g}</h3>
      <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-4">
        {MOMENTS.filter((m) => m.group === g).map((m) => {
          const e = current(all, m.id), live = e && !e.how;
          return (
            <li key={m.id}>
              <Link href={`/coach/up/${m.id}`} className={`group relative isolate flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-[22px] bg-surface p-4 ${live ? "outline-3 -outline-offset-3 outline-accent" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset(`/art/${m.photo}.webp`)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" style={{ objectPosition: m.pos ?? "50% 25%" }} />
                <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/45 via-50% to-transparent" />
                {live && <span className="mb-2 self-start rounded-full bg-accent px-3 py-1 text-[0.92rem] font-bold text-accent-ink">{e.due === null ? "No day yet" : cap(dayName(e.due, today))}</span>}
                <span className="font-display text-[1.5rem] font-bold uppercase leading-[0.94] lg:text-[1.9rem]">{m.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      </section>
      ))}
    </>
  );
}
