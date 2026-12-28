"use client";
/** The Library's shelves: a row that slides, and the posters on it. */
import Link from "next/link";
import type { ReactNode } from "react";
import { Bookmark, Check, ChevronRight, Play } from "lucide-react";
import { asset } from "@/lib/base";
import { countIn, minutesIn, time, type Program, type Session } from "@/lib/library";
import { savePlan, usePlan } from "@/lib/lesson/state";
import { drop, programRef, saveLater, whereIs } from "@/lib/plan";

export function Shelf({ title, note, more, children }: { title: string; note?: ReactNode; more?: { href: string; name: string }; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <div className="mb-3 flex items-baseline gap-3">
        <h2 className="text-[1.7rem] lg:text-[2rem]">{title}</h2>
        {note}
        {more && <Link href={more.href} aria-label={more.name} className="ml-auto flex min-h-11 shrink-0 items-center gap-0.5 self-center font-semibold text-ink-muted hover:text-ink">See all<ChevronRight size={18} aria-hidden /></Link>}
      </div>
      <ul className="no-bar -mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-1 lg:-mx-10 lg:scroll-px-10 lg:gap-4 lg:px-10">{children}</ul>
    </section>
  );
}

/** Save for later, on the corner of a poster. */
export function Mark({ refId, title }: { refId: string; title: string }) {
  const plan = usePlan(), on = !!plan && whereIs(plan, refId) !== null;
  return (
    <button type="button" disabled={!plan} aria-pressed={on} aria-label={`Save for later: ${title}`} onClick={() => savePlan((p) => (on ? drop(p, refId) : saveLater(p, refId)))} className="absolute right-1 top-1 grid size-12 place-items-center">
      <span className={`grid size-9 place-items-center rounded-full ${on ? "bg-accent text-accent-ink" : "bg-night/60 text-ink"}`}><Bookmark size={17} fill={on ? "currentColor" : "none"} aria-hidden /></span>
    </button>
  );
}

/** A program: a big one, with how long and for whom. */
export function ProgramPoster({ p, done, on }: { p: Program; done: (ref: string) => boolean; on: boolean }) {
  const n = countIn(p, done), all = p.sessions.length;
  return (
    <li className="relative w-[74vw] max-w-[310px] shrink-0 snap-start lg:w-[calc((100%-2rem)/3)]">
      <Link href={`/journeys/${p.id}`} className="group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[24px] bg-surface p-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(`/art/scene-${p.cover}.webp`)} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-105" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night from-8% via-night/55 via-48% to-transparent to-80%" />
        {on && <span className="mb-2.5 self-start rounded-full bg-accent px-3 py-1 text-[0.9rem] font-bold text-accent-ink">On now</span>}
        <span className="font-display text-[2.1rem] font-bold uppercase leading-[0.92]">{p.title}</span>
        <span className="mt-2.5 text-[0.98rem] font-semibold">{all} sessions · {time(minutesIn(p))}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[0.98rem] text-ink-muted">{n === all && <Check size={16} className="text-accent" aria-hidden />}{n === all ? "Done" : n ? `${n} of ${all} done` : p.level}</span>
        {n > 0 && n < all && <span aria-hidden className="mt-3 block h-1.5 overflow-hidden rounded-full bg-ink/25"><span className="block h-full rounded-full bg-accent" style={{ width: `${(n / all) * 100}%` }} /></span>}
      </Link>
      {!on && n < all && <Mark refId={programRef(p.id)} title={p.title} />}
    </li>
  );
}

/** What is under a saved one: put it first on Today, or that it is there. */
export const DoNext = ({ s, on, next }: { s: Session; on: boolean; next: (ref: string) => void }) => on
  ? <p className="mt-2 grid min-h-11 place-items-center font-bold text-accent">On Today</p>
  : <button type="button" onClick={() => next(s.ref)} aria-label={`Do next: ${s.title}`} className="mt-2 min-h-11 w-full rounded-control bg-surface-muted text-[0.95rem] font-bold hover:bg-line">Do next</button>;

/** One lesson or video. `foot`: something under it. */
export function Poster({ s, done, onOpen, foot }: { s: Session; /** opens in place instead */ onOpen?: () => void; done?: boolean; foot?: ReactNode }) {
  return (
    <li className={`relative shrink-0 snap-start w-[152px] lg:w-[186px]`}>
      <Link href={s.href} onClick={onOpen && ((e) => { e.preventDefault(); onOpen(); })} className="group block">
        <span className={`relative block overflow-hidden rounded-[18px] bg-surface aspect-[4/5]`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset(s.img)} alt="" loading="lazy" className={`absolute inset-0 h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-105 ${done ? "opacity-45" : ""}`} />
          {done ? <span className="absolute bottom-2.5 left-2.5 grid size-8 place-items-center rounded-full bg-accent text-accent-ink"><Check size={18} strokeWidth={3} aria-label="Done" /></span>
            : s.kind === "video" && <span aria-hidden className="absolute bottom-2.5 left-2.5 grid size-8 place-items-center rounded-full bg-night/70"><Play size={14} fill="currentColor" /></span>}
        </span>
        <span className="mt-2.5 block font-semibold leading-snug underline-offset-4 group-hover:underline">{s.title}</span>
        <span className="mt-0.5 block text-[0.92rem] text-ink-muted">{s.kind === "program" ? "Program" : `${s.min} min`}</span>
      </Link>
      <Mark refId={s.ref} title={s.title} />
      {foot}
    </li>
  );
}
