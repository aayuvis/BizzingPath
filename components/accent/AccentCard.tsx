"use client";
import Link from "next/link";
import { AudioLines, ChevronRight } from "lucide-react";
import { EMPTY, setFor, type AccentLog } from "@/lib/accent/plan";
import { useKey } from "@/lib/lesson/state";
import { useLens } from "@/lib/store";
import { dayNumber } from "@/lib/today";
import { Beats } from "./Beats";

/** The door to the accent coach: today's first word, as it is said. */
export function AccentCard({ className = "" }: { className?: string }) {
  const lens = useLens();
  const log = useKey<AccentLog>("bp_accent", EMPTY);
  const w = lens && log ? setFor(lens, log, dayNumber())[0] : null;
  return (
    <Link href="/accent" className={`flex min-h-[132px] items-center gap-4 rounded-card bg-surface p-5 hover:bg-surface-muted ${className}`}>
      <AudioLines size={30} aria-hidden className="shrink-0 text-accent" />
      <span className="min-w-0 flex-1">
        <span className="mb-3 block font-display text-[1.7rem] font-bold uppercase leading-[0.95]">Americanize your English</span>
        {w && <><span className="mb-2 block font-semibold">{w.word}</span><Beats say={w.say} stress={w.stress} size="sm" /></>}
      </span>
      <ChevronRight size={20} aria-hidden className="shrink-0 text-ink-muted" />
    </Link>
  );
}
