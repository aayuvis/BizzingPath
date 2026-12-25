"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { asset } from "@/lib/base";
import { dayName, isOver, momentOf, NO_ENTRIES, open, type Entry } from "@/lib/coach/moments";
import { useKey } from "@/lib/lesson/state";
import { dayNumber } from "@/lib/today";

/** For Today: the talk that's coming, or how the last one went. Nothing prepared, nothing shown. */
export function NextMoment({ className = "" }: { className?: string }) {
  const [today] = useState(() => dayNumber());
  const e = open(useKey<Entry[]>("bp_moments", NO_ENTRIES) ?? NO_ENTRIES)[0], m = e && momentOf(e.id);
  if (!m) return null;
  const over = isOver(e, today);
  return (
    <Link href={`/coach/up/${m.id}`} className={`flex min-h-[104px] items-center gap-4 overflow-hidden rounded-card bg-surface pr-5 hover:bg-surface-muted ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/art/${m.photo}.webp`)} alt="" className="h-[104px] w-[104px] shrink-0 object-cover" style={{ objectPosition: m.pos ?? "50% 25%" }} />
      <span className="min-w-0 flex-1 py-3">
        <span className="block font-display text-[1.6rem] font-bold uppercase leading-[0.95]">{over ? "How did it go?" : m.short}</span>
        <span className="mt-1.5 block font-semibold text-accent">{over ? m.short : e.due === null ? "No day yet" : dayName(e.due, today).replace(/^./, (c) => c.toUpperCase())}</span>
      </span>
      <ChevronRight size={20} aria-hidden className="shrink-0 text-ink-muted" />
    </Link>
  );
}
