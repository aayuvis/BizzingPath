"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import type { LessonPack } from "@/lib/content/schemas";
import { buildDaily, LINES, poolFor } from "@/lib/daily";
import { saveDaily, useKey, type DailyLog } from "@/lib/lesson/state";
import { useRung } from "@/lib/profile";
import { buttonClass } from "@/components/ui/Button";
import { SwipeCard } from "./SwipeCard";
import { WeekDots } from "./WeekDots";

/** Today opens on something to do: the day's first card, live. Once played, the week. */
export function DailyHero({ path, day }: { path: LessonPack[]; day: number }) {
  const router = useRouter();
  const rung = useRung();
  const today = (useKey<DailyLog>("bp_daily", {}) ?? {})[day];
  const daily = useMemo(() => buildDaily(poolFor(path, rung), day), [path, day, rung]);
  const right = today?.picks.filter(Boolean).length ?? 0;
  if (!today?.picks.length)
    return (
      <section>
        <h1 className="mb-4 text-[2.6rem] lg:text-[3.2rem]">Lands or falls flat?</h1>
        <SwipeCard compact card={daily.lines[0]} onPick={(lands) => { saveDaily(day, { picks: [lands === daily.lines[0].lands] }); router.push("/daily?v=1"); }} />
      </section>
    );
  return (
    <section className="rounded-card bg-surface p-5">
      <div className="mb-4 flex items-end justify-between">
        <h1 className="text-[2.2rem]">{today.done ? "Done for today" : "Finish the Daily"}</h1>
        <p className="stat text-[2.8rem] text-accent">{right}<span className="text-[1.2rem] text-ink-muted">/{LINES}</span></p>
      </div>
      <WeekDots />
      {!today.done && <Link href="/daily" className={buttonClass("primary", "mt-5 w-full")}>Carry on</Link>}
    </section>
  );
}
