"use client";
/** Two days after a film: did its line get used at work? Three taps to choose from, and a count. Never a streak. */
import { useState } from "react";
import { dueLine, lineUsed, useKey, type Used, type UsedLog } from "@/lib/lesson/state";

interface FilmCard { id: string; line: string }

const SAID: [NonNullable<Used["said"]>, string][] = [["used", "Used it"], ["not-yet", "Not yet"], ["no", "Not for me"]];

export function UsedIt({ films }: { films: FilmCard[] }) {
  const log = useKey<UsedLog>("bp_used", {}) ?? {};
  const [now] = useState(() => Date.now());
  const [told, setTold] = useState<{ film: FilmCard; said: Used["said"] } | null>(null);
  const f = told?.film ?? films.find((x) => x.id === dueLine(log, now));
  if (!f) return null;
  const count = Object.values(log).filter((u) => u.said === "used").length;
  return (
    <section aria-labelledby="used" className="rounded-card bg-surface p-5 lg:p-7">
      {told ? (
        <p role="status" className="text-[1.15rem] font-semibold">{told.said === "used" ? (count === 1 ? "Your first line, used for real." : `That’s ${count} lines used for real.`) : told.said === "not-yet" ? "No rush. The moment will come." : "Okay. That one’s put away."}</p>
      ) : (
        <>
          <h2 id="used" className="tag mb-2 text-accent">Did you use it?</h2>
          <p className="mb-4 font-display text-[1.8rem] font-bold leading-[1.02]">{f.line}</p>
          <div className="grid grid-cols-3 gap-2">
            {SAID.map(([said, label]) => <button key={said} type="button" onClick={() => { lineUsed(f.id, said, Date.now()); setTold({ film: f, said }); }} className={`min-h-12 rounded-control px-2 text-[0.98rem] font-bold ${said === "used" ? "bg-accent text-accent-ink" : "bg-surface-muted"}`}>{label}</button>)}
          </div>
        </>
      )}
    </section>
  );
}
