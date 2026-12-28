"use client";
import { useEffect, type ReactNode } from "react";
import { Volume2, X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { COURSES, type CourseId } from "@/lib/course";
import { speak, stopSpeaking, warm } from "@/lib/speech/device";
import type { Voice } from "@/lib/speech/clips";

/** One day, over the whole screen: how far along at the top, one thing at a time under it. */
export function DayScreen({ title, at, of, onClose, children }: { title: string; at: number; of: number; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    warm();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); stopSpeaking(); };
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 overflow-y-auto bg-bg">
      <div className="mx-auto flex min-h-dvh max-w-[960px] flex-col px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-[max(env(safe-area-inset-top),12px)]">
        <header className="mb-4 flex items-center gap-4">
          <button type="button" onClick={onClose} aria-label="Close" className="-ml-2 grid size-12 shrink-0 place-items-center rounded-full"><X size={24} aria-hidden /></button>
          <span role="progressbar" aria-valuemin={0} aria-valuemax={of} aria-valuenow={at} aria-label={title} className="flex flex-1 gap-1.5">{Array.from({ length: of }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < at ? "bg-accent" : i === at ? "bg-ink" : "bg-line"}`} />)}</span>
        </header>
        {children}
      </div>
    </div>
  );
}

/** The end of a day: which day it was, and one line to say before tonight. */
export function DayDone({ course, day, line, voice, onDone }: { course: CourseId; day: string; line: string; voice: Voice | "coach"; onDone: () => void }) {
  const days = COURSES[course].days, i = days.findIndex((d) => d.id === day), next = days[i + 1];
  return (
    <div className="rise mx-auto flex w-full max-w-[620px] flex-1 flex-col justify-center">
      <p className="font-display text-[1.7rem] font-bold uppercase leading-none text-ink-muted">Day</p>
      <p className="stat text-[8rem] !leading-[0.85] text-accent">{i + 1}<span className="text-[2.4rem] text-ink-muted">/{days.length}</span></p>
      <h1 className="mt-5 text-[2.6rem]">Say this one today</h1>
      <button type="button" onClick={() => void speak(line, 1, voice)} aria-label={`Hear: ${line}`} className="mt-4 flex min-h-16 items-center gap-4 rounded-card bg-lens-tint p-5 text-left text-[1.35rem] font-semibold leading-snug"><Volume2 size={24} aria-hidden className="shrink-0 text-accent" />{line}</button>
      {next && <p className="mt-6 text-ink-muted">Tomorrow: <b className="text-ink">{next.title}</b></p>}
      <button type="button" onClick={onDone} className={buttonClass("primary", "mt-6 min-h-14 w-full")}>Done</button>
    </div>
  );
}
