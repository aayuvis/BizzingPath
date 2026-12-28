"use client";
/** The Library: what's on (or one picked for them), then shelves: their own list, programs by what they're for, a shelf per skill with the lowest first, the funny ones. */
import Link from "next/link";
import { useState } from "react";
import { Search, X } from "lucide-react";
import { BOX } from "@/components/tools/bits";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { countIn, forSkill, minutesIn, nextSession, pickFor, programById, SHELVES, SHORTS, search, sessionOf, time, type Program } from "@/lib/library";
import { ALL_ITEMS, AXES, GOALS, ISSUES } from "@/lib/onboarding/config";
import { useProfile } from "@/lib/profile";
import { useKey } from "@/lib/lesson/state";
import { isKnown } from "@/lib/score";
import type { Answers } from "@/lib/skills";
import { useRating } from "@/lib/useRating";
import { Row } from "./bits";
import { Poster, ProgramPoster, Shelf } from "./Poster";
import { useLibrary } from "./useLibrary";

export function LibraryView() {
  const l = useLibrary(), profile = useProfile(), rating = useRating(), answers = useKey<Answers>("bp_answers", {});
  const [text, setText] = useState(""), [find, setFind] = useState(false);
  const head = (
    <header className="mb-5 flex min-h-14 items-center justify-between gap-4">
      {find ? <label className="flex-1"><span className="sr-only">Search the Library</span><input autoFocus type="search" value={text} maxLength={60} autoComplete="off" placeholder="Salary, small talk, my boss" onChange={(e) => setText(e.target.value)} className={BOX} /></label> : <h1 className="text-[2.6rem] lg:text-[3.4rem]">Library</h1>}
      <button type="button" aria-label={find ? "Close search" : "Search"} onClick={() => { setFind(!find); setText(""); }} className="grid size-12 shrink-0 place-items-center rounded-full bg-surface hover:bg-surface-muted">{find ? <X size={21} aria-hidden /> : <Search size={21} aria-hidden />}</button>
    </header>
  );
  if (!l || profile === undefined || !rating || !answers) return <>{head}<div className="min-h-[80dvh]" aria-busy="true" /></>;
  const { plan, lens, done } = l;
  if (text.trim()) {
    const found = search(text, lens);
    return (
      <>
        {head}
        <section aria-label="Found">
          <p role="status" className="mb-3 text-ink-muted">{found.length ? `${found.length} found` : "Nothing with that word. Try a shorter one."}</p>
          <ul className="grid gap-2 lg:grid-cols-2">{found.slice(0, 40).map((s) => <li key={s.ref}><Row s={s} done={s.kind === "program" ? l.over(s.ref.slice(2)) : done(s.ref)} /></li>)}</ul>
        </section>
      </>
    );
  }
  const on = l.over(plan.on) ? undefined : programById(plan.on);
  const known = isKnown(profile, rating, answers);
  const skills = known ? [...AXES].sort((a, b) => rating.now[a.id] - rating.now[b.id]) : [...AXES];
  const pick = on ? null : pickFor({
    interview: !!l.interview && !l.interview.end && !l.interview.how,
    issues: ISSUES.filter((i) => profile?.answers.issues.includes(i.id)), goal: GOALS.find((g) => g.id === profile?.answers.goal), low: known ? skills[0] : undefined,
  }, (id) => l.over(id));
  const hero = on ?? pick?.program;
  const list = [...(plan.next ? [plan.next] : []), ...plan.later].flatMap((r) => sessionOf(r, lens) ?? []);
  return (
    <>
      {head}
      <div className="flex flex-col gap-10 lg:gap-14">
        {hero && <Hero p={hero} n={countIn(hero, done)} tag={on ? "On now" : "Picked for you"} line={on ? hero.line : pick!.why} next={on && sessionOf(nextSession(on, done)!, lens)!} />}
        {list.length > 0 && (
          <Shelf title="Your list">
            {list.map((s) => <Poster key={s.ref} s={s} foot={s.ref === plan.next ? <p className="mt-2 grid min-h-11 place-items-center font-bold text-accent">On Today</p> : <button type="button" onClick={() => l.next(s.ref)} aria-label={`Do next: ${s.title}`} className="mt-2 min-h-11 w-full rounded-control bg-surface-muted text-[0.95rem] font-bold hover:bg-line">Do next</button>} />)}
          </Shelf>
        )}
        {SHELVES.map((x) => <Shelf key={x.title} title={x.title}>{x.programs.map((p) => <ProgramPoster key={p.id} p={p} done={done} on={p === on} />)}</Shelf>)}
        {skills.map((a, i) => (
          <Shelf key={a.id} title={a.label} note={known && <span className="stat text-[1.5rem] text-ink-muted" aria-label={`Your number: ${rating.now[a.id]}`}>{rating.now[a.id]}{i === 0 && <span className="ml-2.5 font-sans text-[0.92rem] font-bold normal-case tracking-normal text-accent">Your lowest</span>}</span>} more={{ href: `/me/skills/${a.id}`, name: `See all for ${a.label}` }}>
            {forSkill(a.id, profile?.order ?? ALL_ITEMS, ALL_ITEMS, done).slice(0, 8).map((r) => <Poster key={r} s={sessionOf(r, lens)!} done={done(r)} />)}
          </Shelf>
        ))}
        <Shelf title="Well, that was awkward" more={{ href: "/watch", name: "See all videos" }}>{[...SHORTS].sort((a, b) => Number(done(a)) - Number(done(b))).slice(0, 10).map((r) => <Poster key={r} s={sessionOf(r, lens)!} done={done(r)} wide />)}</Shelf>
      </div>
    </>
  );
}

function Hero({ p, n, tag, line, next }: { p: Program; n: number; tag: string; line: string; next?: { title: string; href: string } }) {
  return (
    <section aria-label={tag} className="relative isolate -mx-5 flex min-h-[min(520px,66dvh)] flex-col justify-end overflow-hidden bg-surface p-5 lg:mx-0 lg:min-h-[500px] lg:rounded-[28px] lg:p-10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/art/scene-${p.cover}.webp`)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_22%]" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-bg from-10% via-bg/80 via-52% to-transparent to-85%" />
      <span aria-hidden className="absolute inset-0 -z-10 hidden bg-gradient-to-r from-bg/85 to-transparent to-65% lg:block" />
      <Link href={`/journeys/${p.id}`} className="group max-w-[620px]">
        <span className="tag mb-2 block text-accent">{tag}</span>
        <h2 className="text-[3.3rem] !leading-[0.86] lg:text-[5rem]">{p.title}</h2>
        <span className="mt-3 block max-w-[46ch] text-[1.08rem] font-semibold leading-snug">{line}</span>
        <span className="mt-2 block text-ink-muted">{p.sessions.length} sessions · {time(minutesIn(p))} · {p.level}</span>
      </Link>
      {next && <span role="img" aria-label={`${n} of ${p.sessions.length} done`} className="mt-4 flex max-w-[420px] gap-1">{p.sessions.map((r, i) => <span key={r} className={`h-1.5 flex-1 rounded-full ${i < n ? "bg-accent" : "bg-ink/25"}`} />)}</span>}
      <Link href={next ? next.href : `/journeys/${p.id}`} className={buttonClass("primary", "mt-5 min-h-14 w-full lg:w-auto lg:min-w-[340px] lg:self-start")}>{next ? `${n ? "Next" : "Start"}: ${next.title}` : "Take a look"}</Link>
    </section>
  );
}
