"use client";
/** One skill: where it is, what lifts it and by how much, what they missed, and three things to do at work. */
import Link from "next/link";
import { useState } from "react";
import { Check, ChevronLeft, Play } from "lucide-react";
import { Row } from "@/components/library/bits";
import { useLibrary } from "@/components/library/useLibrary";
import { ToonPlayer } from "@/components/watch/Toon";
import { asset } from "@/lib/base";
import type { ToonInfo } from "@/lib/feed";
import { forSkill, sessionOf } from "@/lib/library";
import { markToon, useKey, type Lessons } from "@/lib/lesson/state";
import { AXES, type AxisId } from "@/lib/onboarding/config";
import { useProfile } from "@/lib/profile";
import { isKnown, missed, SKILLS } from "@/lib/score";
import { gain, type Answers } from "@/lib/skills";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";
import { useLift, useRating } from "@/lib/useRating";
import { Ring } from "./Ring";

export function SkillView({ id, film }: { id: AxisId; film?: ToonInfo }) {
  const s = usePath(), l = useLibrary(), profile = useProfile(), [today] = useState(() => dayNumber());
  const open = s.ready ? s.path.map((p) => p.itemId) : [];
  const now = useRating(open), was = useRating(open, undefined, today - 6), lift = useLift(open);
  const answers = useKey<Answers>("bp_answers", {}), lessons = useKey<Lessons>("bp_lessons", {});
  const [all, setAll] = useState(false), [play, setPlay] = useState(false);
  if (!s.ready || !l || !now || !was || !lift || !answers || !lessons || profile === undefined) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const ax = AXES.find((a) => a.id === id)!, skill = SKILLS[id]!, known = isKnown(profile, now, answers), v = now.now[id], up = gain(now, was, id);
  const refs = forSkill(id, profile?.order ?? open, open, l.done).filter((r) => r !== `v:${film?.id}`);
  // The three that lift it most, in the order of their plan when they tie; at least one lesson and one video when there are any.
  const worth = refs.filter((r) => !l.done(r)).map((ref) => ({ ref, n: lift(ref, id) })).filter((x) => x.n > 0);
  const lesson = worth.filter((x) => !x.ref.startsWith("v:")), video = worth.filter((x) => x.ref.startsWith("v:"));
  const raise = [...lesson.slice(0, 2), ...video.slice(0, 1)];
  const miss = missed(id, s.path, answers, lessons);
  const list = refs.filter((r) => !raise.some((x) => x.ref === r));
  return (
    <div className="mx-auto max-w-[720px]">
      <Link href="/today" className="mb-4 inline-flex min-h-11 items-center gap-1 font-semibold text-ink-muted hover:text-ink"><ChevronLeft size={19} aria-hidden />Today</Link>
      <section className="relative isolate mb-9 flex min-h-[290px] items-end gap-5 overflow-hidden rounded-[26px] bg-surface p-5 lg:min-h-[340px] lg:gap-7 lg:p-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(`/art/scene-${skill.photo}.webp`)} alt="" className="absolute inset-x-0 top-0 -z-10 h-[82%] w-full object-cover object-[50%_20%]" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-surface from-22% via-surface/75 via-55% to-transparent" />
        <Ring parts={[known ? v / 100 : 0]} className="size-[104px] lg:size-[128px]"><span aria-label={known ? `${ax.label}: ${v} of 100` : "No number yet"} className="stat block text-center text-[2.9rem] !leading-none lg:text-[3.6rem]">{known ? v : "–"}</span></Ring>
        <div className="min-w-0 flex-1">
          <h1 className="text-[2.5rem] !leading-[0.9] lg:text-[3.4rem]">{ax.label}</h1>
          <p className="mt-1.5 font-semibold leading-snug">{skill.what}</p>
          {known && up !== 0 && <p className={`mt-1 font-bold ${up > 0 ? "text-accent" : "text-ink-muted"}`}>{up > 0 ? "+" : "−"}{Math.abs(up)} this week</p>}
        </div>
      </section>
      {film && (
        <button type="button" onClick={() => setPlay(true)} className="mb-9 flex w-full items-center gap-4 overflow-hidden rounded-card bg-surface pr-5 text-left hover:bg-surface-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset(`/watch/img/${film.poster}.webp`)} alt="" className="h-[132px] w-[118px] shrink-0 object-cover object-[50%_62%]" />
          <span className="min-w-0 flex-1 py-4"><span className="block font-display text-[1.7rem] font-bold uppercase leading-none">{ax.label} in a minute</span><span className="mt-1.5 flex items-center gap-1.5 leading-snug text-ink-muted">{l.done(`v:${film.id}`) && <Check size={17} aria-label="Watched" className="shrink-0 text-accent" />}Three ways to raise it</span></span>
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-accent-ink"><Play size={20} fill="currentColor" /></span>
        </button>
      )}
      {play && <ToonPlayer toon={film!} onClose={() => setPlay(false)} onSeen={() => markToon(film!.id)} back="Done" />}
      <div className="flex flex-col gap-10">
        {raise.length > 0 && (
          <section aria-labelledby="raise">
            <h2 id="raise" className="mb-3 text-[1.9rem]">Raise it</h2>
            <ul className="space-y-2">{raise.map(({ ref, n }, i) => <li key={ref}><Row s={sessionOf(ref, l.lens)!} now={i === 0}><span className="stat shrink-0 pr-3 text-[1.9rem] text-accent" aria-label={`Up to ${n} points`}>+{n}</span></Row></li>)}</ul>
            <p className="mt-2.5 text-[0.92rem] text-ink-muted">Up to that much, with every question right.</p>
          </section>
        )}
        {miss.length > 0 && (
          <section aria-labelledby="missed">
            <h2 id="missed" className="mb-3 text-[1.9rem]">You missed {miss.length === 1 ? "this" : "these"}</h2>
            <ul className="space-y-2">
              {miss.map((m) => (
                <li key={m.id} className="rounded-card bg-surface p-5">
                  <p className="font-semibold leading-snug">{m.q}</p>
                  <p className="mt-3 border-l-4 border-accent pl-3"><span className="tag block">What works here</span>{m.a}</p>
                  <Link href={`/lesson/${m.packId}`} className="mt-2 inline-flex min-h-11 items-center font-semibold text-ink-muted underline underline-offset-4 hover:text-ink">{m.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section aria-labelledby="work">
          <h2 id="work" className="mb-3 text-[1.9rem]">At work this week</h2>
          <ol className="divide-y divide-line rounded-card bg-surface px-5">{skill.moves.map((m, i) => <li key={m} className="flex gap-4 py-4"><span aria-hidden className="stat w-5 shrink-0 text-[1.5rem] text-accent">{i + 1}</span><span className="font-semibold leading-snug">{m}</span></li>)}</ol>
        </section>
        {list.length > 0 && (
          <section aria-labelledby="rest">
            <h2 id="rest" className="mb-3 text-[1.9rem]">Everything for {ax.label.toLowerCase()}</h2>
            <ul className="space-y-2">{(all ? list : list.slice(0, 4)).map((r) => <li key={r}><Row s={sessionOf(r, l.lens)!} done={l.done(r)} /></li>)}</ul>
            {!all && list.length > 4 && <button type="button" onClick={() => setAll(true)} className="mt-3 min-h-12 w-full rounded-control bg-surface-muted font-bold hover:bg-line">Show all {list.length}</button>}
          </section>
        )}
      </div>
    </div>
  );
}
