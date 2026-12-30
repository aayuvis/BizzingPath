"use client";
/** The cartoons: a row of them, and one played on the whole screen. Made by tools/toon. */
import { count } from "@/lib/count";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Check, Play, X } from "lucide-react";
import { asset } from "@/lib/base";
import type { ToonInfo } from "@/lib/feed";
import { Share } from "./Share";

/** The lesson a video belongs to, at your place in it. */
export interface LessonLink { href: string; title: string }
export type LessonOf = (video: string) => LessonLink | undefined;

/** What the sections are called. Never "cartoons" on screen. */
export const shelfOf = (t: ToonInfo) => (t.real ? REAL_FILMS : t.skill ? SKILL_FILMS : TOONS);
export const TOONS = "Well, That Was Awkward", SKILL_FILMS = "The Six Skills", REAL_FILMS = "They Uprooted First";

export function Toons({ title = TOONS, toons, first, seen = {}, onSeen, lesson, save }: { title?: string; save?: (v: { id: string; title: string }) => ReactNode; toons: ToonInfo[]; /** the one a shared link opens */ first?: string; seen?: Record<string, number>; onSeen?: (id: string) => void; lesson?: LessonOf }) {
  const [open, setOpen] = useState(() => toons.findIndex((t) => t.id === first));
  const cards = useRef<(HTMLButtonElement | null)[]>([]);
  const close = () => { const card = cards.current[open]; setOpen(-1); requestAnimationFrame(() => card?.focus()); }; // once the page behind is live again
  return (
    <section id={title.toLowerCase().replace(/[^a-z]+/g, "-")} aria-label={title} className="scroll-mt-14 pt-7">
      <h2 className="mb-3 px-5 font-display text-[1.9rem] font-bold uppercase leading-none lg:px-0 lg:text-[2.4rem]">{title}</h2>
      <ul className="no-bar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 lg:scroll-px-0 lg:gap-5 lg:px-0">
        {toons.map((t, i) => (
          <li key={t.id} className="w-[62vw] max-w-[290px] shrink-0 snap-start">
            <button ref={(b) => { cards.current[i] = b; }} type="button" onClick={() => setOpen(i)} className="group block w-full text-left">
              <span className="relative block aspect-[2/3] overflow-hidden rounded-card bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset(`/watch/img/${t.poster}.webp`)} alt="" loading="lazy" className={`absolute inset-0 h-full w-full object-cover ${t.real ? "object-bottom" : "object-[50%_60%]"} transition-transform duration-500 group-hover:scale-105`} />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-night via-night/10 to-transparent" />
                <span className="absolute inset-x-4 bottom-4 block font-display text-[1.75rem] font-bold uppercase leading-[0.95]">{t.title}</span>
              </span>
            </button>
            <span className="tnum mt-1 flex min-h-12 items-center gap-1.5 text-[0.95rem] text-ink-muted">{seen[t.id] && <Check size={16} className="text-accent" aria-label="Seen" />}<span className="flex-1">{Math.round(t.dur / 60)} min</span>{save?.(t)}</span>
          </li>
        ))}
      </ul>
      {toons[open] && <ToonPlayer key={open} toon={toons[open]} onSeen={() => onSeen?.(toons[open].id)} lesson={lesson?.(toons[open].id)} next={toons[(open + 1) % toons.length]} onNext={() => setOpen((open + 1) % toons.length)} onClose={close} />}
    </section>
  );
}

export function ToonPlayer({ toon, next, back, lesson, onNext, onSeen, onClose }: { toon: ToonInfo; next?: ToonInfo; /** a button that says where closing leads */ back?: string; lesson?: LessonLink; onNext?: () => void; onSeen?: () => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => count(["open", `v:${toon.id}`]), [toon.id]);
  useEffect(() => {
    const d = box.current!;
    d.showModal(); // the browser keeps focus inside, and Escape closes it
    void d.querySelector("video")!.play().catch(() => {}); // opened by a link, it waits for a tap
  }, []);
  return (
    <dialog ref={box} aria-label={toon.title} onCancel={(e) => { e.preventDefault(); onClose(); }} className="m-0 h-dvh max-h-none w-screen max-w-none bg-night text-ink">
      <div className="mx-auto flex h-full max-w-[760px] flex-col gap-3 px-3 pb-[max(env(safe-area-inset-bottom),14px)] pt-[max(env(safe-area-inset-top),12px)]">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-12 shrink-0 place-items-center rounded-full bg-surface-muted"><X size={24} aria-hidden /></button>
          <h2 className="font-display text-[1.6rem] font-bold uppercase leading-none">{toon.title}</h2>
        </div>
        <video src={asset(`/watch/clip/${toon.id}.mp4`)} poster={asset(`/watch/img/${toon.poster}.webp`)} controls playsInline preload="auto" onEnded={onSeen} aria-label={toon.title} className="min-h-0 w-full flex-1 object-contain" />
        <div className="flex flex-wrap justify-center gap-3">
          {back && <button type="button" onClick={onClose} className="min-h-14 rounded-control bg-accent px-6 font-bold text-accent-ink">{back}</button>}
          {next && <button type="button" onClick={onNext} className="inline-flex min-h-14 items-center gap-3 rounded-control bg-accent px-6 text-left font-bold text-accent-ink"><Play size={20} fill="currentColor" aria-hidden />{next.title}</button>}
          {lesson && <Link href={lesson.href} className="inline-flex min-h-14 items-center rounded-control bg-surface-muted px-6 font-bold">Lesson: {lesson.title}</Link>}
          <Share film={toon} label="Share" />
        </div>
      </div>
    </dialog>
  );
}
