"use client";
/** The one big number on Today: hard things done at work, this week. Everything else about the person sits behind it. */
import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { saveReps, useKey } from "@/lib/lesson/state";
import { useProfile } from "@/lib/profile";
import { inWeek, mondayOf, REPS, WEEK_GOAL } from "@/lib/reps";
import { NO_LOOP, type Loop } from "@/lib/skills";
import { useReps } from "@/lib/useReps";

export function RepsCard({ day }: { day: number }) {
  const reps = useReps(), profile = useProfile(), loop = useKey<Loop>("bp_loop", NO_LOOP);
  const [open, setOpen] = useState(false);
  if (!reps || !loop) return <section className="min-h-[190px] rounded-[26px] bg-surface lg:col-span-2" aria-busy="true" />;
  const monday = mondayOf(day), n = inWeek(reps, monday), was = inWeek(reps, monday - 7), line = loop.moves.find((m) => m.day === day && !m.said);
  return (
    <section aria-label="Your reps" className="rounded-[26px] bg-surface p-5 lg:col-span-2 lg:p-7">
      <div className="flex items-center gap-5 lg:gap-8">
        <Link href="/me/reps" aria-label={`${n} of ${WEEK_GOAL} reps this week. See all`} className="group flex min-w-0 flex-1 items-center gap-4 lg:gap-6">
          <span aria-hidden className={`stat text-[6.4rem] !leading-[0.8] lg:text-[8rem] ${n ? "text-accent" : "text-ink-muted"}`}>{n}</span>
          <span aria-hidden className="min-w-0 max-w-[340px] flex-1">
            <span className="block font-display text-[1.6rem] font-bold uppercase leading-[0.95] lg:text-[2rem]">{n === 1 ? "Rep" : "Reps"} this week</span>
            <span className="mt-3 flex gap-1.5">{Array.from({ length: Math.max(WEEK_GOAL, Math.min(n, 7)) }, (_, i) => <span key={i} className={`h-3 flex-1 rounded-full ${i < n ? "bg-accent" : "bg-line"}`} />)}</span>
            <span className="mt-2 flex items-center gap-1 text-[0.95rem] font-semibold text-ink-muted group-hover:text-ink">{n >= WEEK_GOAL ? "Goal met" : `Goal: ${WEEK_GOAL}`}{was > 0 && ` · Last week ${was}`}<ChevronRight size={16} /></span>
          </span>
        </Link>
        {!open && <button type="button" onClick={() => setOpen(true)} className={buttonClass("secondary", "shrink-0 max-sm:hidden")}><Plus size={20} aria-hidden />I did one</button>}
      </div>
      {!n && !open && <p className="mt-4">{REPS.what} {REPS.zero}</p>}
      {line && !open && <p className="mt-4 border-t border-line pt-4"><span className="tag mb-1 block text-accent">Use this today</span><span className="block text-[1.15rem] font-bold leading-snug">{line.text}</span></p>}
      {open ? (
        <div className="rise mt-5" role="group" aria-label={REPS.ask}>
          <p className="mb-3 font-semibold">{REPS.ask} <span className="font-normal text-ink-muted">{REPS.counts}</span></p>
          <div className="flex flex-wrap gap-2">
            {REPS.kinds.map((k) => <button key={k.id} type="button" onClick={() => { saveReps((l) => [...l, { day, k: k.id }]); setOpen(false); }} className="min-h-12 rounded-full border-2 border-accent px-4 font-semibold hover:bg-accent hover:text-accent-ink">{k.label}</button>)}
            <button type="button" onClick={() => setOpen(false)} className="min-h-12 px-3 font-semibold text-ink-muted underline underline-offset-4">Not now</button>
          </div>
        </div>
      ) : <button type="button" onClick={() => setOpen(true)} className={buttonClass("secondary", "mt-4 w-full sm:hidden")}><Plus size={20} aria-hidden />I did one</button>}
      {profile === null && !open && <Link href="/start" className="mt-3 inline-flex min-h-11 items-center font-semibold text-ink-muted underline underline-offset-4">Find my start</Link>}
    </section>
  );
}
