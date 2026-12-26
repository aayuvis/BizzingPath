"use client";
/** The full check's door on Me, from day 21, and its quiet reminder on Today once it is due. */
import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { ASKS, isDue, nextDue, remind } from "@/lib/check";
import { daysPlayed, EMPTY_FEED, type FeedLog } from "@/lib/feed";
import { saveCheck, useKey } from "@/lib/lesson/state";
import { GOAL } from "@/lib/skills";
import { useCheck } from "@/lib/profile";
import { dayOf } from "./Skills";

export function CheckCard() {
  const log = useCheck();
  const [now] = useState(() => Date.now());
  const days = daysPlayed(useKey<FeedLog>("bp_feed", EMPTY_FEED));
  if (!log) return null;
  const n = Object.keys(log.draft ?? {}).length;
  const taken = log.checks.length > 0;
  if (!n && !taken && days < GOAL) return null;
  const due = isDue(log, now);
  return (
    <section className="rounded-card bg-surface p-5" aria-labelledby="check">
      <h2 id="check" className="mb-2 text-[1.7rem]">{taken ? "Your skills" : "The full check"}</h2>
      <p className="mb-5 text-ink-muted">
        {n ? `You’re ${n} of ${ASKS.length} in.` : due ? "It’s time to see what has changed." : taken ? `Next check: ${dayOf(nextDue(log)!)}.` : "26 skills, one by one, in seven minutes. You don’t have to."}
      </p>
      <div className="grid gap-2">
        {(n > 0 || due || !taken) && <Link href="/check" className={buttonClass("primary", "w-full")}>{n ? "Carry on" : taken ? "Take it again" : "Take the full check"}</Link>}
        {taken && <Link href="/me/skills" className={buttonClass("secondary", "w-full")}>See all my skills</Link>}
      </div>
    </section>
  );
}

export function CheckDue() {
  const log = useCheck();
  const [now] = useState(() => Date.now());
  if (!log || !remind(log, now)) return null;
  return (
    <article className="rounded-card bg-surface p-5">
      <p className="tag mb-2">{Math.round((now - log.checks[0].at) / 86_400_000)} days since your first check</p>
      <p className="mb-4 font-semibold">What has changed at work? Take the full check again.</p>
      <div className="grid grid-cols-2 gap-2">
        <Link href="/check" className={buttonClass("primary")}>Check</Link>
        <button type="button" onClick={() => saveCheck((l) => ({ ...l, later: now }))} className={buttonClass("secondary")}>Not now</button>
      </div>
    </article>
  );
}
