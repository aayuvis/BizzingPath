"use client";
import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { asset } from "@/lib/base";
import { buttonClass } from "@/components/ui/Button";
import { ABOUT, FACES, NOTES } from "@/lib/founders";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";

/** What the founders wrote: their words, one thing to try, and where to work on it. */
export function NotesView() {
  const s = usePath();
  const lesson = (item?: string) => (s.ready ? s.path.find((p) => p.itemId === item) : undefined);
  // Opened from a card: go to that note.
  useEffect(() => { document.getElementById(location.hash.slice(1))?.scrollIntoView(); }, []);
  return (
    <>
      <div className="flex max-w-3xl flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
        <span aria-hidden className="flex shrink-0 -space-x-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {FACES.map((f) => <img key={f} src={asset(f)} alt="" className="size-20 rounded-full border-4 border-bg object-cover lg:size-28" />)}
        </span>
        <p className="text-[1.1rem]">{ABOUT}</p>
      </div>
      <ul className="mt-6 grid gap-4 lg:grid-cols-2">
        {NOTES.map((n) => {
          const l = lesson(n.item);
          const to = n.href ?? (l && { to: `/lesson/${l.id}`, label: `Lesson: ${l.title}` });
          return (
            <li key={n.id} id={n.id} className="flex scroll-mt-6 flex-col rounded-card bg-surface p-5 lg:p-7">
              <h3 className="mb-4 text-[1.9rem] !leading-[1]">{n.title}</h3>
              <blockquote className="space-y-3 border-l-4 border-accent pl-4 text-[1.1rem] leading-relaxed">
                {n.quote.map((q) => <p key={q}>{q}</p>)}
              </blockquote>
              <p className="mb-5 mt-5 text-[1rem]"><b className="text-accent">Try this. </b>{n.tryThis}</p>
              {to && <Link href={to.to} className={buttonClass("secondary", "mt-auto w-full")}>{to.label}</Link>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** One note a day, on Me. */
export function NoteCard() {
  const n = NOTES[dayNumber() % NOTES.length];
  return (
    <Link href={`/notes#${n.id}`} className="block rounded-card bg-surface p-5 hover:bg-surface-muted lg:p-7">
      <span className="tag mb-3 block text-accent">Founder’s note</span>
      <span className="block text-[1.15rem] font-semibold leading-snug">{n.short}</span>
      <span className="mt-3 flex items-center justify-between gap-3 text-[0.9rem] text-ink-muted">The whole story<ArrowRight size={18} aria-hidden /></span>
    </Link>
  );
}

/** At the end of a lesson a founder has a story about: somebody lived this. */
export function LivedIt({ item }: { item: string }) {
  const n = NOTES.find((x) => x.item === item);
  if (!n) return null;
  return (
    <Link href={`/notes#${n.id}`} className="mb-8 flex items-center gap-4 rounded-card bg-surface p-4 hover:bg-surface-muted lg:gap-6 lg:p-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {n.photo && <img src={asset(n.photo)} alt="" className="size-20 shrink-0 self-start rounded-card object-cover lg:size-28" />}
      <span className="min-w-0">
        <span className="tag mb-2 block text-accent">A founder lived this one</span>
        <span className="block text-[1.05rem] font-semibold leading-snug">“{n.short}”</span>
        <span className="mt-2 flex items-center gap-2 text-[0.95rem] text-ink-muted">The whole story<ArrowRight size={16} aria-hidden /></span>
      </span>
    </Link>
  );
}
