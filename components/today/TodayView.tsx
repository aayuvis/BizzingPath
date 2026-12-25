"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Car, Coffee, Mic, Timer, type LucideIcon } from "lucide-react";
import { buttonClass, ButtonLink, Stat } from "@/components/ui/Button";
import { Inline } from "@/components/content/Inline";
import { CheckpointScale } from "@/components/lesson/LessonPlayer";
import { CheckDue } from "@/components/check/CheckCard";
import { AccentCard } from "@/components/accent/AccentCard";
import { CultureCard } from "@/components/culture/CultureCard";
import { NextMoment } from "@/components/coach/NextMoment";
import { FeedHero } from "@/components/feed/FeedHero";
import { NoteCard } from "@/components/founders/NotesView";
import { PresencePanel } from "@/components/presence/PresenceMap";
import { UsaCard } from "@/components/usa/UsaCard";
import { JourneyNext } from "@/components/journey/JourneyCards";
import { useJourneyPacks } from "@/components/journey/useJourneys";
import { isJourney } from "@/lib/journeys";
import type { LessonPack } from "@/lib/content/schemas";
import { cardsDone, EMPTY_FEED, ROUND, type FeedFilm, type FeedLog } from "@/lib/feed";
import { challengeOutcome, DRILL_DAYS, itemOf, useKey, type Challenge, type CheckpointRating, type DrillSet, type Lessons } from "@/lib/lesson/state";
import { buildSteps } from "@/lib/lesson/steps";
import { remind } from "@/lib/check";
import { useCheck, useEvidence, useProfile } from "@/lib/profile";
import { compose, MOMENT_META, MOMENTS, type Moment, type Session } from "@/lib/sessions/compose";
import { driveQueue } from "@/lib/sessions/advance";
import { buildScript, scriptSeconds } from "@/lib/sessions/drive";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";

const ICON: Partial<Record<Moment, LucideIcon>> = { two: Timer, coffee: Coffee, drive: Car, evening: Mic };
const mins = (s: number) => Math.max(1, Math.ceil(s / 60));

/** First visit: find the start first. Skipping is remembered. */
function useStartGate(): boolean {
  const router = useRouter();
  const profile = useProfile();
  const skip = useKey<number>("bp_skip", 0);
  const go = profile === null && skip === 0;
  useEffect(() => {
    if (go) router.replace("/start");
  }, [go, router]);
  return profile !== undefined && skip !== null && !go;
}

export function TodayView({ photo, film, films }: { photo: ReactNode; film: ReactNode; films: FeedFilm[] }) {
  const open = useStartGate();
  const s = usePath();
  const lessons = useKey<Lessons>("bp_lessons", {}) ?? {};
  const heard = useKey<string[]>("bp_heard", []) ?? [];
  const feed = useKey<FeedLog>("bp_feed", EMPTY_FEED);
  const ev = useEvidence();
  const profile = useProfile();
  if (!open || !s.ready)
    return "error" in s && s.error ? <p className="text-ink-muted">Couldn’t load your lessons ({s.error}). Check your connection and reload.</p> : <div className="min-h-[80dvh]" aria-busy="true" />;

  const { path, at } = s;
  const day = dayNumber();
  const cur = path.find((p) => p.id === at.packId)!;
  const learned = path.filter((p) => ev[p.itemId]?.learned).length;
  const applied = path.filter((p) => ev[p.itemId]?.applied).length;
  const prog = lessons[cur.id];
  const steps = prog?.steps || buildSteps(cur).length;
  const pct = prog && !prog.done ? Math.round((prog.step / steps) * 100) : Math.round(((at.cardsDone + at.quizDone) / (cur.cards.length + cur.quiz.length + 1)) * 100);
  const played = cardsDone(feed?.days[day]) >= ROUND;
  const allDone = learned === path.length;

  const queue = driveQueue(path, at, heard);
  const byId = Object.fromEntries(path.map((p) => [p.id, p]));
  const secs = (m: Moment) => {
    const ss: Session = m === "drive" ? compose(m, queue, { packId: queue[0].id, cardsDone: 0, quizDone: 0 }, day) : compose(m, path, at, day);
    return m === "drive" ? scriptSeconds(buildScript(ss, byId)) : ss.seconds;
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr] lg:items-start">
      <div className="flex min-w-0 flex-col gap-4">
        <NextMoment />
        <FeedHero path={path} day={day} films={films} />

        <section className="relative isolate flex min-h-[300px] flex-col justify-end overflow-hidden rounded-card bg-surface p-5 lg:p-7">
          {photo}
          <p className="tag mb-2 text-accent">{allDone ? (path[0].lens === "US" ? "Every open lesson done" : "Path complete") : pct > 0 ? `Lesson ${learned + 1} · ${pct}% done` : `Lesson ${learned + 1}`}</p>
          <h2 className="text-[2.4rem] !leading-[0.95] lg:text-[3rem]">{cur.title}</h2>
          {profile?.reasons[cur.itemId] && <p className="mt-2 text-[0.95rem] text-ink-muted">{profile.reasons[cur.itemId]}</p>}
          <ButtonLink href={`/lesson/${cur.id}`} variant={played ? "primary" : "secondary"} className="mt-5 w-full">
            {allDone ? "Do it again" : pct > 0 ? "Pick up where you left off" : `Start · ${mins(compose("commute", path, { packId: cur.id, cardsDone: 0, quizDone: 0 }, day).seconds)} min`}
          </ButtonLink>
        </section>

        <JourneyNext />

        {film}

        {path[0].lens !== "US" && <AccentCard />}

        <section aria-labelledby="moments">
          <h2 id="moments" className="mb-3 mt-3 text-[1.7rem]">Got a minute?</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {MOMENTS.filter((m) => m !== "commute").map((m) => {
              const Icon = ICON[m] ?? Timer;
              return (
                <li key={m} className="min-w-0">
                  <Link href={`/session/${m}`} className="flex h-full min-h-[124px] flex-col justify-between rounded-card bg-surface p-4 hover:bg-surface-muted">
                    <span className="flex items-start justify-between">
                      <span className="stat text-[2.5rem]">{mins(secs(m))}<span className="ml-1 text-[1rem] text-ink-muted">min</span></span>
                      <Icon size={20} aria-hidden className="mt-1 text-accent" />
                    </span>
                    <span className="text-[0.95rem] font-semibold leading-tight">{MOMENT_META[m].label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <Due byId={byId} day={day} />

      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="grid grid-cols-3 gap-3">
          <Stat value={learned} unit={`/${path.length}`} label="Lessons" />
          <Stat value={applied} label="Applied" />
          <Week day={day} />
        </div>
        <PresencePanel items={path.map((p) => p.itemId)} />
        <UsaCard />
        <CultureCard />
        <NoteCard />
      </div>
    </div>
  );
}

/** Active minutes over the last seven days. A total, never a streak. */
function Week({ day }: { day: number }) {
  const act = useKey<Record<string, number>>("bp_activity", {}) ?? {};
  const days = Array.from({ length: 7 }, (_, i) => act[day - 6 + i] ?? 0);
  const max = Math.max(...days, 300);
  return (
    <div className="flex items-start justify-between gap-2">
      <Stat value={Math.round(days.reduce((a, b) => a + b, 0) / 60)} unit="min" label="7 days" />
      <div aria-hidden className="hidden h-9 items-end gap-1 sm:flex">
        {days.map((d, i) => <span key={i} className={`w-1.5 rounded-full ${d ? "bg-accent" : "bg-surface-muted"}`} style={{ height: `${Math.max(10, (d / max) * 100)}%` }} />)}
      </div>
    </div>
  );
}

/** What is waiting for a tap: challenges, today's drill, a checkpoint 30 days on. */
function Due({ byId: onPath, day }: { byId: Record<string, LessonPack>; day: number }) {
  const challenges = useKey<Record<string, Challenge>>("bp_challenges", {}) ?? {};
  const drills = useKey<DrillSet[]>("bp_drills", []) ?? [];
  const checks = useKey<Record<string, CheckpointRating>>("bp_checkpoints", {}) ?? {};
  // Journey lessons are not on the path: fetched only if one of them left something here.
  const extra = useJourneyPacks([...Object.keys(challenges), ...Object.keys(checks), ...drills.map((d) => d.packId)].some((id) => isJourney(itemOf(id))));
  const byId = { ...onPath, ...Object.fromEntries(extra.map((p) => [p.id, p])) };
  const open = Object.entries(challenges).filter(([id, c]) => byId[id] && c.outcome !== "done" && !(c.outcomeAt && dayNumber(c.outcomeAt) >= day));
  const live = drills.filter((d) => byId[d.packId]?.dailyDrills.length && day - d.from >= 0 && day - d.from < DRILL_DAYS);
  const drill = live[live.length - 1];
  const log = useCheck();
  const [now] = useState(() => Date.now());
  const full = !!log && remind(log, now);
  const check = Object.entries(checks).find(([id, c]) => byId[id] && dayNumber(c.reAskAt) <= day);
  if (!open.length && !drill && !check && !full) return null;
  return (
    <section aria-labelledby="due" className="flex flex-col gap-3">
      <h2 id="due" className="mt-3 text-[1.7rem]">At work</h2>
      <CheckDue />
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
