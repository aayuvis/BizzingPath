"use client";
/** After the day's first round: two taps, both of which can be passed. Then what moved. */
import { useState } from "react";
import { saveLoop, useKey } from "@/lib/lesson/state";
import { useRung } from "@/lib/profile";
import { heightOf, moveToAsk, NO_LOOP, sayMove, type Loop, type Said } from "@/lib/skills";

const DID: [Said, string][] = [["did", "Did it"], ["not-yet", "Not yet"], ["no-chance", "No chance to"]];
const FEEL: [1 | 0 | -1, string][] = [[1, "Too easy"], [0, "Just right"], [-1, "Too hard"]];

/** Which question is next, if any. Kept as they are tapped, so coming back never asks again. */
export function useCheckin(day: number, on: boolean): "move" | "feel" | null {
  const loop = useKey<Loop>("bp_loop", NO_LOOP);
  if (!on || !loop) return null;
  return moveToAsk(loop, day) ? "move" : loop.feel[day] === undefined ? "feel" : null;
}

export function Checkin({ ask, day }: { ask: "move" | "feel"; day: number }) {
  const loop = useKey<Loop>("bp_loop", NO_LOOP) ?? NO_LOOP;
  const m = moveToAsk(loop, day);
  const say = (said: Said) => saveLoop((l) => sayMove(l, m!.day, said));
  const feel = (f: 1 | 0 | -1 | null) => saveLoop((l) => ({ ...l, feel: { ...l.feel, [day]: f } }));
  const btn = "min-h-16 w-full rounded-card bg-surface px-5 text-left text-[1.2rem] font-bold hover:bg-surface-muted";
  return (
    <div className="flex h-full flex-col justify-end px-6 pb-6 pt-20">
      <div className="my-auto">
        <h2 className="text-[2.7rem]">{ask === "move" ? "Did you use it?" : "How were the cards?"}</h2>
        {ask === "move" && <p className="mt-5 font-display text-[1.9rem] font-bold leading-[1.05] text-accent">{m!.text}</p>}
      </div>
      <div className="grid gap-2.5">
        {ask === "move"
          ? DID.map(([k, label], i) => <button key={k} type="button" data-key={i + 1} onClick={() => say(k)} className={btn}>{label}</button>)
          : FEEL.map(([k, label], i) => <button key={k} type="button" data-key={i + 1} onClick={() => feel(k)} className={btn}>{label}</button>)}
        <button type="button" onClick={() => (ask === "move" ? say("skip") : feel(null))} className="min-h-12 font-semibold text-ink-muted">Skip</button>
      </div>
    </div>
  );
}

/** What the last tap will change. Said once, on the closing screen. */
export function Tomorrow({ day }: { day: number }) {
  const rung = useRung(), loop = useKey<Loop>("bp_loop", NO_LOOP), [d] = useState(day);
  if (!loop?.feel[d]) return null;
  const now = heightOf(rung, loop.feel, d), next = heightOf(rung, loop.feel, d + 1);
  return <p className="mt-3 text-[1.1rem]">{next > now ? "Tomorrow’s questions go up a level." : next < now ? "Tomorrow’s questions come down a level." : loop.feel[d] === 1 ? "You’re on the top level already." : "You’re on the first level already. It gets easier with days."}</p>;
}
