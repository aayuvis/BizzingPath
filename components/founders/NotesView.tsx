"use client";
import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { FOUNDERS, NOTES } from "@/lib/founders";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";

const Route = ({ stops }: { stops: string[] }) => (
  <span className="tag flex flex-wrap items-center gap-2 text-accent">
    {stops.map((s, i) => <span key={s} className="flex items-center gap-2">{i > 0 && <ArrowRight size={14} aria-label="to" />}{s}</span>)}
  </span>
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
      {FOUNDERS.map((f) => (
        <section key={f.id} aria-label={f.route.join(" to ")}>
          <Route stops={f.route} />
          <ul className="mt-5 grid gap-4 lg:grid-cols-2">
            {f.notes.map((n) => {
              const l = lesson(n.item);
              const to = n.href ?? (l && { to: `/lesson/${l.id}`, label: `Lesson: ${l.title}` });
              return (
                <li key={n.id} id={n.id} className="flex scroll-mt-6 flex-col rounded-card bg-surface p-5 lg:p-7">
                  <h2 className="mb-4 text-[1.9rem] !leading-[1]">{n.title}</h2>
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
      <span className="mt-3 flex items-center justify-between gap-3 text-[0.9rem] text-ink-muted">{n.route.join(" → ")}<ArrowRight size={18} aria-hidden /></span>
    </Link>
  );
}
