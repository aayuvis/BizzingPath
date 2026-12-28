"use client";
/** The lesson, first and largest on Today; and beside it, only when there is one, the thing that can't wait: a talk this week, a check that is due, day 21. */
import Link from "next/link";
import { useState } from "react";
import { CheckDue } from "@/components/check/CheckCard";
import { NextMoment } from "@/components/coach/NextMoment";
import { StyleCard } from "@/components/style/StyleCard";
import { finished, NO_STYLE, type StyleLog } from "@/lib/style-log";
import { InterviewNext } from "@/components/interview/InterviewNext";
import { presses, type Interview } from "@/lib/interview";
import { UpNext } from "@/components/library/UpNext";
import { useLibrary } from "@/components/library/useLibrary";
import { upNext } from "@/lib/library";
import { buttonClass, ButtonLink } from "@/components/ui/Button";
import { remind } from "@/lib/check";
import { isOver, NO_ENTRIES, open, type Entry } from "@/lib/coach/moments";
import type { LessonPack } from "@/lib/content/schemas";
import { useKey, type Lessons } from "@/lib/lesson/state";
import { buildSteps } from "@/lib/lesson/steps";
import { asset } from "@/lib/base";
import { AXES } from "@/lib/onboarding/config";
import { axisOf, GOAL } from "@/lib/skills";
import { useRating } from "@/lib/useRating";
import { useCheck, useEvidence, useProfile } from "@/lib/profile";
import { compose } from "@/lib/sessions/compose";
import type { Position } from "@/lib/sessions/compose";

export function Pressing({ day, days }: { day: number; days: number }) {
  const moments = useKey<Entry[]>("bp_moments", NO_ENTRIES), log = useCheck(), style = useKey<StyleLog>("bp_style", NO_STYLE);
  const [now] = useState(() => Date.now());
  const interview = useKey<Interview | null>("bp_interview", null);
  if (!moments || !log) return null;
  if (interview && presses(interview, day)) return <InterviewNext p={interview} today={day} />;
  const talk = open(moments)[0];
  if (talk && talk.due !== null && (isOver(talk, day) || talk.due - day < 7)) return <NextMoment />;
  if (remind(log, now)) return <CheckDue />;
  if (days === 7 && style && !finished(style)) return <StyleCard />; // offered once, a week in
  if (days === GOAL)
    return (
      <section className="rounded-card bg-surface p-5 lg:p-7">
        <h2 className="mb-2 text-[2.1rem]">21 days in</h2>
        <p className="mb-5">See where you started and where you are now.</p>
        <Link href="/me" className={buttonClass("secondary", "w-full")}>Then and now</Link>
      </section>
    );
  return null;
}

export function TheLesson({ path, at, day }: { path: LessonPack[]; at: Position; day: number }) {
  const lessons = useKey<Lessons>("bp_lessons", {}), ev = useEvidence(), profile = useProfile(), library = useLibrary();
  const rating = useRating(path.map((p) => p.itemId));
  if (!lessons || !rating || !library) return <section className={BIG} aria-busy="true" />;
  const cur = path.find((p) => p.id === at.packId)!;
  const up = upNext(library.plan, library.done);
  if (up) return <UpNext up={up} lens={library.lens} className={BIG} lesson={cur} />;
  const prog = lessons[cur.id];
  const pct = prog && !prog.done ? Math.round((prog.step / (prog.steps || buildSteps(cur).length)) * 100) : Math.round(((at.cardsDone + at.quizDone) / (cur.cards.length + cur.quiz.length + 1)) * 100);
  const learned = path.filter((p) => ev[p.itemId]?.learned).length, allDone = learned === path.length;
  const skill = AXES.find((a) => a.id === axisOf(cur.itemId)), known = !!profile || rating.measuredAt !== null;
  const why = profile?.reasons[cur.itemId];
  return (
    <section className={BIG}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/art/scene-${cur.itemId}.webp`)} alt="" className="absolute inset-x-0 top-0 -z-10 h-[78%] w-full object-cover object-[50%_22%]" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-surface from-24% via-surface/60 via-48% to-transparent to-75%" />
      <p className="tag mb-3 text-accent">{allDone ? (path[0].lens === "US" ? "Every open lesson done" : "Path complete") : `Today’s lesson${pct > 0 ? ` · ${pct}% done` : ""}`}</p>
      <h1 className="text-[3.4rem] !leading-[0.88] lg:text-[4.8rem]">{cur.title}</h1>
      {skill && <p className="mt-4 text-[1.15rem] font-semibold">Builds your {skill.label.toLowerCase()}{known && `. You’re at ${rating.now[skill.id]}`}.</p>}
      {why && !why.toLowerCase().includes(cur.title.toLowerCase()) && <p className="mt-1 text-ink-muted">{why}</p>}
      <ButtonLink href={`/lesson/${cur.id}`} className="mt-6 min-h-16 w-full">
        {allDone ? "Do it again" : pct > 0 ? "Pick up where you left off" : `Start · ${Math.max(1, Math.ceil(compose("commute", path, { packId: cur.id, cardsDone: 0, quizDone: 0 }, day).seconds / 60))} min`}
      </ButtonLink>
    </section>
  );
}
const BIG = "relative isolate flex min-h-[min(520px,56dvh)] flex-col justify-end overflow-hidden rounded-[26px] bg-surface p-6 lg:min-h-[min(720px,82dvh)] lg:p-9";
