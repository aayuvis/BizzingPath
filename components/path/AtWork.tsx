"use client";
import { Inline } from "@/components/content/Inline";
import { useJourneyPacks } from "@/components/journey/useJourneys";
import { CheckpointScale } from "@/components/lesson/LessonPlayer";
import { buttonClass } from "@/components/ui/Button";
import type { LessonPack } from "@/lib/content/schemas";
import { isJourney } from "@/lib/journeys";
import { challengeOutcome, DRILL_DAYS, itemOf, useKey, type Challenge, type CheckpointRating, type DrillSet } from "@/lib/lesson/state";
import { dayNumber } from "@/lib/today";

/** What is waiting for a tap: challenges, today's drill, a checkpoint 30 days on. */
export function AtWork({ byId: onPath, day }: { byId: Record<string, LessonPack>; day: number }) {
  const challenges = useKey<Record<string, Challenge>>("bp_challenges", {}) ?? {};
  const drills = useKey<DrillSet[]>("bp_drills", []) ?? [];
  const checks = useKey<Record<string, CheckpointRating>>("bp_checkpoints", {}) ?? {};
  // Journey lessons are not on the path: fetched only if one of them left something here.
  const extra = useJourneyPacks([...Object.keys(challenges), ...Object.keys(checks), ...drills.map((d) => d.packId)].some((id) => isJourney(itemOf(id))));
  const byId = { ...onPath, ...Object.fromEntries(extra.map((p) => [p.id, p])) };
  const open = Object.entries(challenges).filter(([id, c]) => byId[id] && c.outcome !== "done" && !(c.outcomeAt && dayNumber(c.outcomeAt) >= day));
  const live = drills.filter((d) => byId[d.packId]?.dailyDrills.length && day - d.from >= 0 && day - d.from < DRILL_DAYS);
  const drill = live[live.length - 1];
  const check = Object.entries(checks).find(([id, c]) => byId[id] && dayNumber(c.reAskAt) <= day);
  if (!open.length && !drill && !check) return null;
  return (
    <section aria-labelledby="due" className="flex flex-col gap-3">
      <h2 id="due" className="text-[1.7rem]">At work</h2>
      {open.map(([id]) => (
        <article key={id} className="rounded-card bg-surface p-5">
          <p className="tag mb-2">Challenge</p>
          <div className="mb-4 space-y-2">{byId[id].assignment.text.map((t, i) => <p key={i}><Inline text={t} /></p>)}</div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => challengeOutcome(id, "done", Date.now())} className={buttonClass("primary")}>Done</button>
            <button type="button" onClick={() => challengeOutcome(id, "not-yet", Date.now())} className={buttonClass("secondary")}>Not yet</button>
          </div>
        </article>
      ))}
      {drill && (
        <article className="rounded-card bg-surface p-5">
          <p className="tag mb-2">Drill · day {day - drill.from + 1} of {DRILL_DAYS}</p>
          <p><Inline text={byId[drill.packId].dailyDrills[(day - drill.from) % byId[drill.packId].dailyDrills.length]} /></p>
        </article>
      )}
      {check && (
        <article className="rounded-card bg-surface p-5">
          <p className="tag mb-2">30 days on</p>
          <p className="mb-4 font-semibold"><Inline text={byId[check[0]].checkpoint.question} /></p>
          <CheckpointScale pack={byId[check[0]]} blank />
        </article>
      )}
    </section>
  );
}
