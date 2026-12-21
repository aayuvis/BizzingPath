"use client";
import { LINES } from "@/lib/daily";
import { useKey, type DailyLog } from "@/lib/lesson/state";
import { dayNumber } from "@/lib/today";

/** Seven days, each as tall as its score. A day not played is just empty: nothing is counted as lost. */
export function WeekDots() {
  const log = useKey<DailyLog>("bp_daily", {}) ?? {};
  const day = dayNumber();
  const days = Array.from({ length: 7 }, (_, i) => day - 6 + i);
  return (
    <ol className="flex items-end gap-2" aria-label="Your last seven days">
      {days.map((d) => {
        const picks = log[d]?.picks ?? [];
        const right = picks.filter(Boolean).length;
        return (
          <li key={d} className="flex-1 text-center" aria-label={picks.length ? `${right} of ${LINES}` : "Not played"}>
            <div className="flex h-14 items-end overflow-hidden rounded-[6px] bg-surface-muted"><span className="w-full bg-accent" style={{ height: `${(right / LINES) * 100}%` }} /></div>
            <span aria-hidden className={`mt-1 block text-[0.68rem] font-bold ${d === day ? "text-accent" : "text-ink-muted"}`}>{"SMTWTFS"[(((d + 4) % 7) + 7) % 7]}</span>
          </li>
        );
      })}
    </ol>
  );
}
