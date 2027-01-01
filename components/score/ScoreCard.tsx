"use client";
/** Today's ring: one ring, two halves, one for each thing to finish today; its middle counts them. And, a card of its own, the score with the six skills: a tap says how to raise one. */
import Link from "next/link";
import { useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { overall } from "@/lib/check";
import { cardsDone, EMPTY_FEED, ROUND, type FeedLog } from "@/lib/feed";
import { useKey } from "@/lib/lesson/state";
import { AXES } from "@/lib/onboarding/config";
import { useProfile } from "@/lib/profile";
import { isKnown, nextTen } from "@/lib/score";
import { gain, NO_LOOP, type Answers, type Loop } from "@/lib/skills";
import { useRating } from "@/lib/useRating";
import { Ring } from "./Ring";

const signed = (n: number) => `${n > 0 ? "+" : "−"}${Math.abs(n)}`;

/** The score out of 100, how far it moved this week, and how far to the next ten. Null while it loads. */
function useScore(items: string[], day: number) {
  const profile = useProfile(), now = useRating(items), [since] = useState(() => day - 6), was = useRating(items, undefined, since), answers = useKey<Answers>("bp_answers", {});
  if (!now || !was || !answers || profile === undefined) return null;
  const known = isKnown(profile, now, answers), score = overall(now.now);
  return { now, was, known, score, up: known && now.measuredAt === was.measuredAt ? score - overall(was.now) : 0, goal: nextTen(score) };
}

export function TodayRing({ day }: { day: number }) {
  const feed = useKey<FeedLog>("bp_feed", EMPTY_FEED), ring = useKey<number>("bp_ring", 0), loop = useKey<Loop>("bp_loop", NO_LOOP);
  if (!feed || ring === null || !loop) return <section className="min-h-[150px] rounded-[26px] bg-surface" aria-busy="true" />;
  const seen = Math.min(ROUND, cardsDone(feed.days[day])), lesson = ring === day, cards = seen >= ROUND, n = Number(lesson) + Number(cards);
  const line = loop.moves.find((m) => m.day === day && !m.said);
  const todo: [string, string, boolean][] = [["One lesson", "or a video or course", lesson], [`${ROUND} cards`, seen > 0 && !cards ? `${seen} done, ${ROUND - seen} to go` : "in Swipe", cards]];
  return (
    <section aria-label="Today’s ring" className="flex flex-col justify-center rounded-[26px] bg-surface p-4 lg:p-5">
      <div className="flex items-center gap-4 lg:gap-6">
        <Ring parts={[lesson ? 1 : 0, seen / ROUND]} className="size-[88px] lg:size-[104px]">
          <span className="block text-center"><span className="stat block text-[2rem] !leading-none lg:text-[2.4rem]">{n}<span className="text-ink-muted">/2</span></span><span className="block text-[0.78rem] font-semibold text-ink-muted">today</span></span>
        </Ring>
        <div className="min-w-0 flex-1">
          <h2 className="text-[1.4rem] !leading-[0.95] lg:text-[1.9rem]">{n === 2 ? "Ring closed" : "Two things a day"}</h2>
          <ul className="mt-2 space-y-1.5 lg:mt-3 lg:space-y-2">
            {todo.map(([name, how, done]) => (
              <li key={name} className="flex items-start gap-2.5 leading-tight">
                <span aria-hidden className={`grid size-[22px] shrink-0 place-items-center rounded-full ${done ? "bg-accent text-accent-ink" : "border-2 border-line"}`}>{done && <Check size={14} strokeWidth={3} />}</span>
                <span><span className={`font-semibold ${done ? "text-ink-muted" : ""}`}>{name}</span> <span className="block text-[0.86rem] text-ink-muted">{done ? "Done" : how}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {line && <p className="mt-4 border-t border-line pt-3"><span className="tag mb-1 block text-accent">Use this today</span><span className="block text-[1.15rem] font-bold leading-snug">{line.text}</span></p>}
    </section>
  );
}

export function ScoreCard({ items, day }: { items: string[]; day: number }) {
  const s = useScore(items, day);
  if (!s) return <section className="min-h-[330px] rounded-[26px] bg-surface lg:min-h-[250px]" aria-busy="true" />;
  const { now, was, known, score, up, goal } = s;
  const low = [...AXES].sort((a, b) => now.now[a.id] - now.now[b.id])[0].id;
  return (
    <section aria-label="Your score" className="flex flex-col justify-center rounded-[26px] bg-surface p-5 lg:p-6">
      <div className="flex items-end justify-between gap-4">
        <div><h2 className="text-[1.5rem] !leading-[0.95] lg:text-[1.9rem]">Your score</h2><p className="mt-1.5 text-[0.92rem] leading-snug text-ink-muted">{known ? "The average of your six skills" : "Eight taps, and you have one to beat."}</p></div>
        {known && <p className="shrink-0 text-right"><span className="stat text-[3.4rem] !leading-[0.8]" aria-label={`Your score: ${score} of 100`}>{score}</span><span className="mt-1.5 block text-[0.86rem] text-ink-muted">{up !== 0 && <span className={up > 0 ? "font-bold text-accent" : "font-bold"}>{signed(up)} this week</span>}{up !== 0 && goal && " · "}{goal && `${goal - score} to reach ${goal}`}</span></p>}
      </div>
      {known ? (
      <ul aria-label="Your six skills" className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(88px,1fr))] gap-2">
        {AXES.map((a) => {
          const v = now.now[a.id], n = gain(now, was, a.id);
          return (
            <li key={a.id}>
              <Link href={`/me/skills/${a.id}`} aria-label={`${a.label} ${v}${n ? `, ${signed(n)} this week` : ""}. How to raise it`} className={`group block rounded-[16px] bg-surface-muted p-3 transition-colors hover:bg-line ${a.id === low ? "ring-2 ring-inset ring-accent" : ""}`}>
            <span className="flex items-center justify-between text-[0.86rem] font-semibold">{a.label}<ChevronRight size={15} aria-hidden className={`max-xl:hidden shrink-0 ${a.id === low ? "text-accent" : "text-ink-muted"}`} /></span>
            <span className="mt-0.5 flex items-baseline gap-1.5"><span className="stat text-[1.9rem] !leading-none">{v}</span>{n !== 0 && <span className={`tnum text-[0.86rem] font-bold ${n > 0 ? "text-accent" : "text-ink-muted"}`}>{signed(n)}</span>}</span>
            <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-bg"><span className="block h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${v}%` }} /></span>
              </Link>
            </li>
          );
        })}
      </ul>
      ) : <Link href="/start" className={buttonClass("secondary", "mt-5 w-full")}>Find my start</Link>}
    </section>
  );
}
