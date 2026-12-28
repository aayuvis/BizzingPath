"use client";
/** The six skill numbers: where each one is, and what moved this week. */
import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { useKey } from "@/lib/lesson/state";
import { AXES } from "@/lib/onboarding/config";
import { useProfile } from "@/lib/profile";
import { gain, lately, NEED, type Answers } from "@/lib/skills";
import { useRating } from "@/lib/useRating";

export function SkillsCard({ items, day }: { items: string[]; day: number }) {
  const profile = useProfile();
  const now = useRating(items), [since] = useState(() => day - 6), was = useRating(items, undefined, since);
  const answers = useKey<Answers>("bp_answers", {});
  if (!now || !was || !answers || profile === undefined) return <section className="min-h-[380px] rounded-card bg-surface" aria-busy="true" />;
  const had = lately(answers);
  const known = !!profile || now.measuredAt !== null;
  return (
    <section aria-labelledby="skills" className="rounded-card bg-surface p-5 lg:p-7">
      <h2 id="skills" className="mb-4 text-[1.7rem]"><Link href="/me" className="hover:underline underline-offset-4">Your six skills</Link></h2>
      <ul className="space-y-3.5">
        {AXES.map((a) => {
          const n = had[a.id].length, left = NEED - n, sure = left <= 0 || now.measuredAt !== null;
          const v = now.now[a.id], up = gain(now, was, a.id);
          const show = known || sure;
          return (
            <li key={a.id} className="grid grid-cols-[6.4rem_1fr_4.6rem] items-center gap-3">
              <span className="text-[0.98rem] font-semibold">{a.label}</span>
              <span aria-hidden className="h-2.5 overflow-hidden rounded-full bg-surface-muted"><span className={`block h-full rounded-full transition-[width] duration-700 ${sure ? "bg-accent" : "bg-ink-muted/50"}`} style={{ width: `${show ? v : 0}%` }} /></span>
              <span className="flex items-baseline justify-end gap-1.5">
                {up !== 0 && show && <span className={`tnum text-[0.86rem] font-bold ${up > 0 ? "text-accent" : "text-ink-muted"}`}><span className="sr-only">This week </span>{up > 0 ? "+" : "−"}{Math.abs(up)}</span>}
                <span className={`stat text-[1.7rem] ${sure ? "" : "text-ink-muted"}`}>{show ? v : "–"}</span>
                {!sure && <span className="sr-only">{show ? "a first guess, " : ""}{left} more {left === 1 ? "answer" : "answers"} to go</span>}
              </span>
            </li>
          );
        })}
      </ul>
      {AXES.some((a) => had[a.id].length < NEED) && now.measuredAt === null && <p className="mt-4 text-[0.92rem] text-ink-muted">{known ? "Gray is a first guess. " : ""}{NEED} answers in the cards make a number yours.</p>}
      {!known && <Link href="/start" className={buttonClass("secondary", "mt-5 w-full")}>Find my start</Link>}
    </section>
  );
}
