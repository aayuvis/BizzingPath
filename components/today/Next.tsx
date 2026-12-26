"use client";
/** One thing after the cards, the most pressing first: a talk this week, a check that is due, day 21, or the next lesson. */
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CheckDue } from "@/components/check/CheckCard";
import { NextMoment } from "@/components/coach/NextMoment";
import { JourneyNext, useNextInJourney } from "@/components/journey/JourneyCards";
import { buttonClass, ButtonLink } from "@/components/ui/Button";
import { remind } from "@/lib/check";
import { isOver, NO_ENTRIES, open, type Entry } from "@/lib/coach/moments";
import type { LessonPack } from "@/lib/content/schemas";
import { useKey, type Lessons } from "@/lib/lesson/state";
import { buildSteps } from "@/lib/lesson/steps";
import { GOAL } from "@/lib/skills";
import { useCheck, useEvidence, useProfile } from "@/lib/profile";
import { compose } from "@/lib/sessions/compose";
import type { Position } from "@/lib/sessions/compose";

export function Next({ path, at, day, days, photo }: { path: LessonPack[]; at: Position; day: number; days: number; photo: ReactNode }) {
  const moments = useKey<Entry[]>("bp_moments", NO_ENTRIES), log = useCheck(), lessons = useKey<Lessons>("bp_lessons", {});
  const ev = useEvidence(), profile = useProfile(), journey = useNextInJourney();
  const [now] = useState(() => Date.now());
  if (!moments || !log || !lessons) return null;
  const talk = open(moments)[0];
  if (talk && talk.due !== null && (isOver(talk, day) || talk.due - day < 7)) return <NextMoment />;
  if (remind(log, now)) return <CheckDue />;
  if (days === GOAL)
    return (
      <section className="rounded-card bg-surface p-5 lg:p-7">
        <h2 className="mb-2 text-[2.1rem]">21 days in</h2>
        <p className="mb-5">See where you started and where you are now.</p>
        <Link href="/me" className={buttonClass("secondary", "w-full")}>Then and now</Link>
      </section>
    );
  const cur = path.find((p) => p.id === at.packId)!;
  const prog = lessons[cur.id];
  const pct = prog && !prog.done ? Math.round((prog.step / (prog.steps || buildSteps(cur).length)) * 100) : Math.round(((at.cardsDone + at.quizDone) / (cur.cards.length + cur.quiz.length + 1)) * 100);
  if (journey && pct === 0) return <JourneyNext />;
  const learned = path.filter((p) => ev[p.itemId]?.learned).length, allDone = learned === path.length;
  return (
    <section className="relative isolate flex min-h-[300px] flex-col justify-end overflow-hidden rounded-card bg-surface p-5 lg:p-7">
      {photo}
      <p className="tag mb-2 text-accent">{allDone ? (path[0].lens === "US" ? "Every open lesson done" : "Path complete") : pct > 0 ? `Lesson ${learned + 1} · ${pct}% done` : `Lesson ${learned + 1}`}</p>
      <h2 className="text-[2.4rem] !leading-[0.95]">{cur.title}</h2>
      {profile?.reasons[cur.itemId] && <p className="mt-2 text-[0.95rem] text-ink-muted">{profile.reasons[cur.itemId]}</p>}
      <ButtonLink href={`/lesson/${cur.id}`} variant="secondary" className="mt-5 w-full">
        {allDone ? "Do it again" : pct > 0 ? "Pick up where you left off" : `Start · ${Math.max(1, Math.ceil(compose("commute", path, { packId: cur.id, cardsDone: 0, quizDone: 0 }, day).seconds / 60))} min`}
      </ButtonLink>
    </section>
  );
}
