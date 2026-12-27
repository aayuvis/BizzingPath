"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { asset } from "@/lib/base";
import { buttonClass } from "@/components/ui/Button";
import { FOUNDERS, NOTES, type Founder } from "@/lib/founders";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";

/** The founder's picture, or the first letter of the name until there is one. */
const Face = ({ f, className }: { f: Founder; className: string }) =>
  f.photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={asset(f.photo)} alt="" className={`${className} shrink-0 rounded-full object-cover`} />
  ) : (
    <span aria-hidden className={`${className} grid shrink-0 place-items-center rounded-full bg-surface-muted font-display text-[1.9rem] font-bold leading-none text-ink`}>{f.name[0]}</span>
  );

/** One founder at a time: who they are, then their words, one thing to try, and where to work on it. */
export function NotesView() {
  const s = usePath();
  const [who, setWho] = useState(FOUNDERS[0].id);
  const f = FOUNDERS.find((x) => x.id === who)!;
  const lesson = (item?: string) => (s.ready ? s.path.find((p) => p.itemId === item) : undefined);
  // Opened from Today: show the founder who wrote that note, then go to it.
  useEffect(() => {
    const id = location.hash.slice(1);
    const by = FOUNDERS.find((x) => x.notes.some((n) => n.id === id));
    if (!by) return;
    const t = setTimeout(() => {
      setWho(by.id);
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    });
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <div role="group" aria-label="Whose notes" className="grid max-w-xl grid-cols-2 gap-2 rounded-card bg-surface p-2">
        {FOUNDERS.map((x) => (
          <button key={x.id} type="button" aria-pressed={x.id === who} onClick={() => setWho(x.id)}
            className={`flex min-h-16 items-center gap-3 rounded-card p-2 text-left text-[1.15rem] font-bold ${x.id === who ? "bg-ink text-night" : "text-ink-muted hover:text-ink"}`}>
            <Face f={x} className="size-12" />{x.name}
          </button>
        ))}
      </div>
      <section aria-label={`${f.name}’s notes`} className="mt-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
          {f.photo && <Face f={f} className="size-32 lg:size-40" />}
          <div>
            <h2 className="text-[2.2rem] !leading-[1]">{f.name}</h2>
            <p className="mt-2 text-[1.1rem] font-semibold">{f.role}</p>
            <p className="mt-1 text-[1rem] text-ink-muted">{f.schools.join(" and ")}</p>
            <p className="text-[1rem] text-ink-muted">{f.places.join(", ")}</p>
          </div>
        </div>
        {!f.notes.length && (
          <div className="mt-6 max-w-xl overflow-hidden rounded-card bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.waiting && <img src={asset(f.waiting.replace(".webp", "-lg.webp"))} alt="" className="aspect-[4/3] w-full object-cover object-top" />}
            <p className="p-5 text-[1.1rem] lg:p-7">{f.name}’s notes are coming.</p>
          </div>
        )}
        <ul className="mt-6 grid gap-4 lg:grid-cols-2">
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
      <span className="mt-3 flex items-center justify-between gap-3 text-[0.9rem] text-ink-muted">{n.by}<ArrowRight size={18} aria-hidden /></span>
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
        <span className="tag mb-2 block text-accent">{n.by} lived this one</span>
        <span className="block text-[1.05rem] font-semibold leading-snug">“{n.short}”</span>
        <span className="mt-2 flex items-center gap-2 text-[0.95rem] text-ink-muted">The whole story<ArrowRight size={16} aria-hidden /></span>
      </span>
    </Link>
  );
}
