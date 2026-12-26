"use client";
/** After the day's first round: two taps, both of which can be passed. Then what moved. */
import { useState } from "react";
import { Inline } from "@/components/content/Inline";
import { useJourneyPacks } from "@/components/journey/useJourneys";
import { isJourney } from "@/lib/journeys";
import { askedToday, challengeOutcome, challengeToAsk, itemOf, saveLoop, useKey, type Challenge } from "@/lib/lesson/state";
import { useRung } from "@/lib/profile";
import { usePath } from "@/lib/usePath";
import { heightOf, moveToAsk, NO_LOOP, sayMove, type Loop, type Said } from "@/lib/skills";

const DID: [Said, string][] = [["did", "Did it"], ["not-yet", "Not yet"], ["no-chance", "No chance to"]];
const FEEL: [1 | 0 | -1, string][] = [[1, "Too easy"], [0, "Just right"], [-1, "Too hard"]];

type Ask = { kind: "challenge"; id: string; text: string[] } | { kind: "move"; day: number; text: string[] } | { kind: "feel" };
/** Which question is next, if any: what they said they would do (a lesson's challenge, or yesterday's line, never both), then the cards. "wait" while a lesson is fetched. */
export function useCheckin(day: number, on: boolean): Ask | "wait" | null {
  const loop = useKey<Loop>("bp_loop", NO_LOOP), all = useKey<Record<string, Challenge>>("bp_challenges", NONE);
  const s = usePath();
  const id = on && all ? challengeToAsk(all, day) : null;
  const extra = useJourneyPacks(!!id && isJourney(itemOf(id)));
  if (!on || !loop || !all) return null;
  if (id && !askedToday(all, day)) {
    if (!s.ready) return "wait";
    const p = [...s.path, ...extra].find((x) => x.id === id);
    if (p) return { kind: "challenge", id, text: p.assignment.text };
  }
  const m = askedToday(all, day) ? null : moveToAsk(loop, day);
  return m ? { kind: "move", day: m.day, text: [m.text] } : loop.feel[day] === undefined ? { kind: "feel" } : null;
}

export function Checkin({ ask, day }: { ask: Ask; day: number }) {
  const say = (said: Said) => {
    if (ask.kind === "challenge") answered(ask.id, said);
    if (ask.kind === "move") saveLoop((l) => sayMove(l, ask.day, said));
  };
  const feel = (f: 1 | 0 | -1 | null) => saveLoop((l) => ({ ...l, feel: { ...l.feel, [day]: f } }));
  const btn = "min-h-16 w-full rounded-card bg-surface px-5 text-left text-[1.2rem] font-bold hover:bg-surface-muted";
  return (
    <div className="flex h-full flex-col justify-end px-6 pb-6 pt-20">
      <div className="my-auto">
        <h2 className="text-[2.7rem]">{ask.kind === "feel" ? "How were the cards?" : ask.kind === "move" ? "Did you use it?" : "Did you do it?"}</h2>
        {ask.kind !== "feel" && <div className={`mt-5 space-y-2 font-display font-bold leading-[1.1] text-accent ${ask.kind === "move" ? "text-[1.9rem]" : "text-[1.45rem]"}`}>{ask.text.map((t) => <p key={t}><Inline text={t} /></p>)}</div>}
      </div>
      <div className="grid gap-2.5">
        {ask.kind === "feel"
          ? FEEL.map(([k, label], i) => <button key={k} type="button" data-key={i + 1} onClick={() => feel(k)} className={btn}>{label}</button>)
          : DID.map(([k, label], i) => <button key={k} type="button" data-key={i + 1} onClick={() => say(k)} className={btn}>{label}</button>)}
        <button type="button" onClick={() => (ask.kind === "feel" ? feel(null) : say("skip"))} className="min-h-12 font-semibold text-ink-muted">Skip</button>
      </div>
    </div>
  );
}
const answered = (id: string, said: Said) => challengeOutcome(id, said === "did" ? "done" : "not-yet", Date.now());
const NONE: Record<string, Challenge> = {};

/** What the last tap will change. Said once, on the closing screen. */
export function Tomorrow({ day }: { day: number }) {
  const rung = useRung(), loop = useKey<Loop>("bp_loop", NO_LOOP), [d] = useState(day);
  if (!loop?.feel[d]) return null;
  const now = heightOf(rung, loop.feel, d), next = heightOf(rung, loop.feel, d + 1);
  return <p className="mt-3 text-[1.1rem]">{next > now ? "Tomorrow’s questions go up a level." : next < now ? "Tomorrow’s questions come down a level." : loop.feel[d] === 1 ? "You’re on the top level already." : "You’re on the first level already. It gets easier with days."}</p>;
}
