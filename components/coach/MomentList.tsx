"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/base";
import { CHAT, current, dayName, GROUPS, isOver, momentOf, MOMENTS, NO_ENTRIES, open, type Entry, type Moment } from "@/lib/coach/moments";
import { useKey } from "@/lib/lesson/state";
import { dayNumber } from "@/lib/today";
import { JobsDoor } from "@/components/jobs/JobsDoor";
import { InterviewDoor } from "@/components/interview/InterviewNext";
import { After, Bubble, Pick, Picks } from "./bits";

const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
function Tile({ m, e, today }: { m: Moment; e?: Entry; today: number }) {
  return (
    <Link href={m.id === "interview" && !e ? "/interview" : `/coach/up/${m.id}`} className={`group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[22px] bg-surface p-4 ${e ? "outline-3 -outline-offset-3 outline-accent" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/art/${m.photo}.webp`)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" style={{ objectPosition: m.pos ?? "50% 25%" }} />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/45 via-50% to-transparent" />
      {e && <span className="mb-2 self-start rounded-full bg-accent px-3 py-1 text-[0.92rem] font-bold text-accent-ink">{e.due === null ? "No day yet" : cap(dayName(e.due, today))}</span>}
      <span className="font-display text-[1.5rem] font-bold uppercase leading-[0.94]">{m.name}</span>
    </Link>
  );
}
const grid = "grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-4";

/** The coach asks what's coming; you pick the room, then the talk. */
export function MomentList() {
  const all = useKey<Entry[]>("bp_moments", NO_ENTRIES);
  const [today] = useState(() => dayNumber());
  const [room, setRoom] = useState<string>();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (room) end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [room]);
  if (!all) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const still = open(all), over = still.find((e) => isOver(e, today)), ahead = still.filter((e) => !isOver(e, today));
  return (
    <div className="space-y-3">
      <div className="mb-6 grid gap-2.5 lg:grid-cols-2 lg:gap-4"><JobsDoor /><InterviewDoor today={today} /></div>
      {over && <div className="mb-8"><After key={over.id + over.at} m={momentOf(over.id)!} e={over} today={today} /></div>}
      {ahead.length > 0 && <ul aria-label="Your next talks" className={`mb-6 ${grid}`}>{ahead.map((e) => <li key={e.id}><Tile m={momentOf(e.id)!} e={e} today={today} /></li>)}</ul>}
      <div className="max-w-[640px] space-y-3">
        <Bubble m={{ k: "coach", text: CHAT.open }} />
        {!room ? <Picks>{GROUPS.map((g) => <Pick key={g} text={g} onClick={() => setRoom(g)} />)}</Picks> : <>
          <Bubble m={{ k: "me", text: room }} />
          <Bubble m={{ k: "coach", text: CHAT.which }} />
        </>}
      </div>
      {room && <div ref={end} className="rise scroll-mb-28 pt-2 lg:scroll-mb-6">
        <ul className={grid}>{MOMENTS.filter((m) => m.group === room).map((m) => { const e = current(all, m.id); return <li key={m.id}><Tile m={m} e={e && !e.how ? e : undefined} today={today} /></li>; })}</ul>
        <button type="button" onClick={() => setRoom(undefined)} className="mt-4 min-h-12 font-semibold text-ink-muted underline underline-offset-4">Something else</button>
      </div>}
    </div>
  );
}
