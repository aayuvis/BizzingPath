"use client";
/** Today's one number, and the two things that close the ring round it. Under it the six skills: a tap says how to raise one. */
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

export function ScoreCard({ items, day }: { items: string[]; day: number }) {
  const profile = useProfile(), now = useRating(items), [since] = useState(() => day - 6), was = useRating(items, undefined, since);
  const feed = useKey<FeedLog>("bp_feed", EMPTY_FEED), ring = useKey<number>("bp_ring", 0), loop = useKey<Loop>("bp_loop", NO_LOOP), answers = useKey<Answers>("bp_answers", {});
  if (!now || !was || !feed || ring === null || !loop || !answers || profile === undefined) return <section className="min-h-[330px] rounded-[26px] bg-surface lg:col-span-2 lg:min-h-[250px]" aria-busy="true" />;
  const known = isKnown(profile, now, answers), score = overall(now.now), up = known && now.measuredAt === was.measuredAt ? score - overall(was.now) : 0, goal = nextTen(score);
  const cards = Math.min(1, cardsDone(feed.days[day]) / ROUND), lesson = ring === day, closed = lesson && cards === 1;
  const line = loop.moves.find((m) => m.day === day && !m.said);
  const low = [...AXES].sort((a, b) => now.now[a.id] - now.now[b.id])[0].id;
  const todo: [string, boolean, string | null][] = [["Lesson", lesson, null], ["Cards", cards === 1, cards > 0 && cards < 1 ? `${Math.round(cards * ROUND)} of ${ROUND}` : null]];
  return (
    <section aria-label="Your score" className="rounded-[26px] bg-surface p-5 lg:col-span-2 lg:p-7">
      <div className="lg:grid lg:grid-cols-[auto_1fr] lg:items-center lg:gap-10">
        <div className="flex items-center gap-5 lg:gap-7">
          <Ring parts={[lesson ? 1 : 0, cards]} className="size-[136px] lg:size-[172px]">
            <span className={`stat block text-center text-[3.9rem] !leading-none lg:text-[5rem] ${known ? "" : "text-ink-muted"}`} aria-label={known ? `Your score: ${score} of 100` : "No score yet"}>{known ? score : "–"}</span>
          </Ring>
          <div className="min-w-0 flex-1 lg:min-w-[210px]">
            <h2 className="text-[1.5rem] !leading-[0.95] lg:text-[1.9rem]">{closed ? "Ring closed" : "Close today’s ring"}</h2>
            <ul className="mt-2.5 space-y-1.5">
              {todo.map(([name, done, part]) => (
                <li key={name} className="flex items-center gap-2.5 font-semibold">
                  <span aria-hidden className={`grid size-6 place-items-center rounded-full ${done ? "bg-accent text-accent-ink" : "border-2 border-line"}`}>{done && <Check size={15} strokeWidth={3} />}</span>
                  <span className={done ? "text-ink-muted" : ""}>{name}{part && <span className="font-normal text-ink-muted"> {part}</span>}</span><span className="sr-only">{done ? "done" : "to do"}</span>
                </li>
              ))}
            </ul>
            {known && <p className="mt-2.5 text-[0.92rem] text-ink-muted">{up !== 0 && <span className={up > 0 ? "font-bold text-accent" : "font-bold"}>{signed(up)} this week</span>}{up !== 0 && goal && <span className="max-lg:hidden"> · </span>}{up !== 0 && <br className="lg:hidden" />}{goal && `${goal - score} to reach ${goal}`}</p>}
          </div>
        </div>
        {known ? (
          <ul aria-label="Your six skills" className="mt-5 grid grid-cols-3 gap-2 lg:mt-0 lg:gap-2.5">
            {AXES.map((a) => {
              const v = now.now[a.id], n = gain(now, was, a.id);
              return (
                <li key={a.id}>
                  <Link href={`/me/skills/${a.id}`} aria-label={`${a.label} ${v}${n ? `, ${signed(n)} this week` : ""}. How to raise it`} className={`group block rounded-[16px] bg-surface-muted p-3 transition-colors hover:bg-line ${a.id === low ? "ring-2 ring-inset ring-accent" : ""}`}>
                    <span className="flex items-center justify-between text-[0.86rem] font-semibold">{a.label}<ChevronRight size={15} aria-hidden className={`max-sm:hidden ${a.id === low ? "text-accent" : "text-ink-muted"}`} /></span>
                    <span className="mt-0.5 flex items-baseline gap-1.5"><span className="stat text-[1.9rem] !leading-none">{v}</span>{n !== 0 && <span className={`tnum text-[0.86rem] font-bold ${n > 0 ? "text-accent" : "text-ink-muted"}`}>{signed(n)}</span>}</span>
                    <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-bg"><span className="block h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${v}%` }} /></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="mt-5 lg:mt-0"><p className="mb-3">Eight taps, and you have a score to beat.</p><Link href="/start" className={buttonClass("secondary", "w-full")}>Find my start</Link></div>
        )}
      </div>
      {line && <p className="mt-5 border-t border-line pt-4"><span className="tag mb-1 block text-accent">Use this today</span><span className="block text-[1.15rem] font-bold leading-snug">{line.text}</span></p>}
    </section>
  );
}
