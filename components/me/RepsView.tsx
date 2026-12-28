"use client";
import { useState } from "react";
import { X } from "lucide-react";
import { SkillsCard } from "@/components/today/Skills";
import { Card } from "@/components/shell/Page";
import { saveReps } from "@/lib/lesson/state";
import { REPS, WEEK_GOAL, weeks } from "@/lib/reps";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";
import { useReps } from "@/lib/useReps";

const date = (day: number) => new Date(day * 86_400_000).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** Behind the big number: the last eight weeks, what each rep was, and the six skills. */
export function RepsView() {
  const reps = useReps(), s = usePath();
  const [today] = useState(() => dayNumber());
  if (!reps || !s.ready) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const list = weeks(reps, today), top = Math.max(WEEK_GOAL, ...list.map((w) => w.n));
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
      <div className="flex min-w-0 flex-col gap-4">
        <Card>
          <h2 className="mb-1 text-[1.7rem]">Week by week</h2>
          <p className="mb-5 text-ink-muted">{REPS.what} {REPS.counts}</p>
          <ol className="flex h-[170px] items-end gap-2">
            {list.map((w, i) => (
              <li key={w.at} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5" aria-label={`Week of ${date(w.at)}: ${w.n}`}>
                <span aria-hidden className="stat text-[1.3rem]">{w.n || ""}</span>
                <span aria-hidden className={`w-full rounded-t-[6px] ${w.n ? (i === list.length - 1 ? "bg-accent" : "bg-ink-muted") : "bg-line"}`} style={{ height: w.n ? `${(w.n / top) * 100}px` : "4px" }} />
                <span aria-hidden className="whitespace-nowrap text-[0.7rem] text-ink-muted">{i % 2 ? date(w.at) : "\u00a0"}</span>
              </li>
            ))}
          </ol>
        </Card>
        {reps.length > 0 && (
          <Card>
            <h2 className="mb-3 text-[1.7rem]">What you did <span className="text-ink-muted">{reps.length}</span></h2>
            <ul className="divide-y divide-line">
              {reps.slice(0, 40).map((r, i) => (
                <li key={`${r.day}-${i}`} className="flex min-h-12 items-center gap-3 py-1.5">
                  <span className="min-w-0 flex-1 font-medium">{r.what}</span>
                  <span className="shrink-0 text-[0.9rem] text-ink-muted">{date(r.day)}</span>
                  {r.tap !== undefined && <button type="button" onClick={() => saveReps((l) => l.filter((_, n) => n !== r.tap))} aria-label={`Remove: ${r.what}, ${date(r.day)}`} className="grid size-11 shrink-0 place-items-center text-ink-muted hover:text-ink"><X size={18} aria-hidden /></button>}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
      <SkillsCard items={s.path.map((p) => p.itemId)} day={today} />
    </div>
  );
}
