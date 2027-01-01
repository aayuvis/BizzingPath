"use client";
import Link from "next/link";
import { useState } from "react";
import { asset } from "@/lib/base";
import { current, dayName, isOver, momentOf, MOMENTS, NO_ENTRIES, open, type Entry, type Moment } from "@/lib/coach/moments";
import { talkHref } from "@/lib/coach/guide";
import { useKey } from "@/lib/lesson/state";
import { dayNumber } from "@/lib/today";
import { After } from "./bits";
import { Guide } from "./Guide";

const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
function Tile({ m, e, today }: { m: Moment; e?: Entry; today: number }) {
  return (
    <Link href={e ? `/coach/up/${m.id}` : talkHref(m)} className={`group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[22px] bg-surface p-4 ${e ? "outline-3 -outline-offset-3 outline-accent" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/art/${m.photo}.webp`)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" style={{ objectPosition: m.pos ?? "50% 25%" }} />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/45 via-50% to-transparent" />
      {e && <span className="mb-2 self-start rounded-full bg-accent px-3 py-1 text-[0.92rem] font-bold text-accent-ink">{e.due === null ? "No day yet" : cap(dayName(e.due, today))}</span>}
      <span className="font-display text-[1.5rem] font-bold uppercase leading-[0.94]">{m.name}</span>
    </Link>
  );
}
const grid = "grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-4";

/** What was left open, the talks with a day, and then the coach asks what you need (Guide). */
export function MomentList() {
  const all = useKey<Entry[]>("bp_moments", NO_ENTRIES);
  const [today] = useState(() => dayNumber());
  if (!all) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const still = open(all), over = still.find((e) => isOver(e, today)), ahead = still.filter((e) => !isOver(e, today));
  return (
    <div className="space-y-3">
      {over && <div className="mb-8"><After key={over.id + over.at} m={momentOf(over.id)!} e={over} today={today} /></div>}
      {ahead.length > 0 && <ul aria-label="Your next talks" className={`mb-6 ${grid}`}>{ahead.map((e) => <li key={e.id}><Tile m={momentOf(e.id)!} e={e} today={today} /></li>)}</ul>}
      <Guide talks={(group) => <ul className={grid}>{MOMENTS.filter((m) => m.group === group).map((m) => { const e = current(all, m.id); return <li key={m.id}><Tile m={m} e={e && !e.how ? e : undefined} today={today} /></li>; })}</ul>} />
    </div>
  );
}
