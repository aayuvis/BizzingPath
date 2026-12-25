"use client";
import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { FOUNDERS, NOTES, type Founder } from "@/lib/founders";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";

/** Who is talking: one card per founder, and a jump to that founder's notes. */
const Who = ({ f }: { f: Founder }) => (
  <li className="flex flex-col rounded-card bg-surface p-5 lg:p-7">
    <div className="flex items-center gap-4">
      <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-accent font-display text-[1.9rem] font-bold leading-none text-night">{f.name[0]}</span>
      <div>
        <h2 className="text-[1.9rem] !leading-[1]">{f.name}</h2>
        <p className="mt-1 text-[1rem] text-ink-muted">{f.role}</p>
      </div>
    </div>
    <dl className="mb-5 mt-5 space-y-3 text-[1rem]">
      <div><dt className="text-[0.9rem] text-ink-muted">Studied at</dt><dd className="font-semibold">{f.schools.join(" and ")}</dd></div>
      <div><dt className="text-[0.9rem] text-ink-muted">Lived and worked in</dt><dd className="font-semibold">{f.places.join(", ")}</dd></div>
    </dl>
    {f.notes.length
      ? <a href={`#${f.id}`} className={buttonClass("secondary", "mt-auto w-full")}>{f.name}’s {f.notes.length} notes</a>
      : <p className="mt-auto text-[1rem] text-ink-muted">{f.name}’s notes are coming.</p>}
  </li>
);

/** Every note: the founder's words, one thing to try, and where to work on it. */
export function NotesView() {
  const s = usePath();
  const lesson = (item?: string) => (s.ready ? s.path.find((p) => p.itemId === item) : undefined);
  // Opened from Today: go to that note once it is on the page.
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);
  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2">{FOUNDERS.map((f) => <Who key={f.id} f={f} />)}</ul>
      {FOUNDERS.filter((f) => f.notes.length).map((f) => (
        <section key={f.id} id={f.id} aria-label={`${f.name}’s notes`} className="mt-10 scroll-mt-6">
          <h2 className="text-[2.2rem] !leading-[1]">{f.name}’s notes</h2>
          <ul className="mt-5 grid gap-4 lg:grid-cols-2">
            {f.notes.map((n) => {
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
        </section>
      ))}
    </>
  );
}

/** One note a day, on Today. */
export function NoteCard() {
  const n = NOTES[dayNumber() % NOTES.length];
  return (
    <Link href={`/notes#${n.id}`} className="block rounded-card bg-surface p-5 hover:bg-surface-muted lg:p-7">
      <span className="tag mb-3 block text-accent">Founder’s note</span>
      <span className="block text-[1.15rem] font-semibold leading-snug">{n.quote[0]}</span>
      <span className="mt-3 flex items-center justify-between gap-3 text-[0.9rem] text-ink-muted">{n.by}<ArrowRight size={18} aria-hidden /></span>
    </Link>
  );
}
