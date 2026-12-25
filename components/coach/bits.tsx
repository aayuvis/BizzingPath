"use client";
import { useState } from "react";
import { ArrowRight, Volume2 } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { daysFrom, dayName, notYet, parts, spoken, wentHow, type Entry, type How, type Moment } from "@/lib/coach/moments";
import { saveMoments } from "@/lib/lesson/state";
import { speak } from "@/lib/speech/device";
import { YOU } from "@/lib/culture";

/** A line to say; what to swap for your own is green. */
export const Line = ({ text, dark }: { text: string; dark?: boolean }) => (
  <>{parts(text).map(([x, mine], i) => (mine ? <span key={i} className={dark ? "underline decoration-2 underline-offset-4" : "text-accent"}>{x}</span> : x))}</>
);
export const Hear = ({ text, voice = YOU, className = "bg-surface-muted hover:bg-line" }: { text: string; voice?: string; className?: string }) => (
  <button type="button" onClick={() => void speak(spoken(text), 1, voice)} aria-label={`Hear: ${spoken(text)}`} className={`grid size-11 shrink-0 place-items-center rounded-full ${className}`}><Volume2 size={19} aria-hidden /></button>
);

const chip = "min-h-12 shrink-0 rounded-control px-4 font-bold";
export function DayPick({ today, due, onPick }: { today: number; due?: number | null; onPick: (d: number | null) => void }) {
  return (
    <div role="group" aria-label="Which day" className="flex flex-wrap gap-2">
      {daysFrom(today).map(([d, name]) => <button key={d} type="button" aria-pressed={due === d} onClick={() => onPick(d)} className={`${chip} ${due === d ? "bg-accent text-accent-ink" : "bg-surface-muted hover:bg-line"}`}>{name}</button>)}
      <button type="button" aria-pressed={due === null} onClick={() => onPick(null)} className={`${chip} ${due === null ? "bg-accent text-accent-ink" : "bg-surface-muted hover:bg-line"}`}>No day yet</button>
    </div>
  );
}

const big = "flex min-h-[64px] w-full items-center justify-between gap-4 border-t border-line px-5 py-3 text-left text-[1.12rem] font-semibold leading-snug hover:bg-surface-muted lg:px-7";
/** Asked from the day after. Two taps, then one thing to do. */
export function After({ m, e, today }: { m: Moment; e: Entry; today: number }) {
  const [how, setHow] = useState<How | undefined>(e.how);
  const [later, setLater] = useState(false);
  const ask = how && m[how], got = ask && ask.opts.find((o) => o.id === e.what);
  return (
    <section aria-label="How did it go?" className="overflow-hidden rounded-[26px] bg-surface" aria-live="polite">
      <div className="p-5 lg:p-7">
        <p className="text-ink-muted">{m.short}{e.due !== null && !e.how && `, ${dayName(e.due, today)}`}</p>
        <h2 className="mt-1 text-[2.5rem] !leading-[0.92] lg:text-[3.4rem]">{got ? got.label : ask ? ask.q : "How did it go?"}</h2>
        {got && <p className="rise mt-4 max-w-[46ch] text-[1.25rem] font-semibold leading-snug"><span className="text-accent">Next: </span>{got.next}</p>}
        {later && <p className="rise mt-3 leading-snug">Okay. I’ll ask again in three days.</p>}
      </div>
      {!got && !later && (ask
        ? ask.opts.map((o) => <button key={o.id} type="button" className={big} onClick={() => saveMoments((l) => wentHow(l, m.id, how, o.id))}>{o.label}<ArrowRight size={19} aria-hidden className="shrink-0 text-accent" /></button>)
        : <>
          <button type="button" className={big} onClick={() => setHow("well")}>It went well<ArrowRight size={19} aria-hidden className="shrink-0 text-accent" /></button>
          <button type="button" className={big} onClick={() => setHow("mixed")}>Not how I wanted<ArrowRight size={19} aria-hidden className="shrink-0 text-accent" /></button>
          <button type="button" className={big} onClick={() => { setLater(true); saveMoments((l) => notYet(l, m.id, today)); }}>It hasn’t happened yet<ArrowRight size={19} aria-hidden className="shrink-0 text-accent" /></button>
        </>)}
    </section>
  );
}
export const again = (label: string, onClick: () => void) => <button type="button" onClick={onClick} className={buttonClass("secondary", "w-full sm:w-auto")}>{label}</button>;
