"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, Square, Star, Volume2, X } from "lucide-react";
import { Inline } from "@/components/content/Inline";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { buildDaily, LINES, poolFor, type Case, type Comeback, type Daily, type LineCard } from "@/lib/daily";
import { saveDaily, togglePhrase, useKey, type DailyLog, type SavedPhrase } from "@/lib/lesson/state";
import { useActiveTime } from "@/lib/lesson/useActive";
import { plain, speak, stopSpeaking, warm } from "@/lib/speech/device";
import { dayNumber } from "@/lib/today";
import { useRung } from "@/lib/profile";
import { usePath } from "@/lib/usePath";
import { SwipeCard } from "./SwipeCard";
import { WeekDots } from "./WeekDots";

type Stage = "lines" | "comeback" | "case" | "end";

/** Three rounds, about 90 seconds. Every tap is kept, so leaving never loses the day. */
export function DailyPlayer() {
  const router = useRouter();
  const s = usePath();
  const log = useKey<DailyLog>("bp_daily", {});
  const [day] = useState(() => dayNumber()); // midnight must not swap the cards mid-round
  const [verdict, setVerdict] = useState(false);
  const [stage, setStage] = useState<Stage | null>(null);
  useActiveTime(true);
  useEffect(warm, []);
  const path = s.ready ? s.path : null;
  const rung = useRung();
  const daily = useMemo(() => (path ? buildDaily(poolFor(path, rung), day) : null), [path, day, rung]);
  const today = log?.[day];
  const n = today?.picks.length ?? 0;

  // Arriving: where the day was left. From Today's card, its answer is shown first.
  useEffect(() => {
    if (!log || stage) return;
    const fromCard = new URLSearchParams(location.search).has("v");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from the device
    setStage(today?.done ? "end" : n < LINES || fromCard ? "lines" : today?.comeback === undefined ? "comeback" : "case");
    setVerdict(fromCard && n > 0);
  }, [log, stage, today, n]);

  const pick = useCallback((lands: boolean) => {
    if (!daily || n >= LINES) return;
    saveDaily(day, { picks: [...(today?.picks ?? []), lands === daily.lines[n].lands] });
    setVerdict(true);
  }, [daily, day, n, today]);
  const next = useCallback(() => {
    setVerdict(false);
    if (n >= LINES) setStage(daily?.comeback ? "comeback" : "case");
  }, [n, daily]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return router.push("/today");
      if (stage !== "lines") return;
      if (verdict && (e.key === "Enter" || e.key === "ArrowRight") && !(e.target instanceof HTMLButtonElement)) next();
      else if (!verdict && e.key === "ArrowRight") pick(true);
      else if (!verdict && e.key === "ArrowLeft") pick(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, verdict, next, pick, router]);

  if (!daily || !stage || !path)
    return <main className="grid min-h-dvh place-items-center px-6 text-center text-ink-muted" aria-busy="true">{"error" in s && s.error ? "Couldn’t load today’s round. Check your connection and reload." : ""}</main>;

  const shown = verdict ? n - 1 : n;
  const right = today?.picks.filter(Boolean).length ?? 0;
  const steps = LINES + 2;
  const at = stage === "lines" ? shown : stage === "comeback" ? LINES : stage === "case" ? LINES + 1 : steps;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col px-5 pb-[max(env(safe-area-inset-bottom),20px)]">
      <header className="flex h-16 items-center gap-3">
        <Link href="/today" aria-label="Leave — your place is kept" className="-ml-2 grid size-11 place-items-center rounded-control text-ink-muted hover:text-ink"><X size={22} aria-hidden /></Link>
        <div className="flex flex-1 gap-1" role="progressbar" aria-label="The Daily" aria-valuemin={0} aria-valuemax={steps} aria-valuenow={at}>
          {Array.from({ length: steps }, (_, i) => (
            <span key={i} className={`h-1.5 rounded-full ${i < LINES ? "flex-1" : "flex-[2]"} ${i < n && i < LINES ? (today!.picks[i] ? "bg-accent" : "bg-ink-muted") : i < at ? "bg-accent" : "bg-surface-muted"}`} />
          ))}
        </div>
        <span className="stat w-9 text-right text-[1.5rem] text-accent" aria-label={`${right} right`}>{right}</span>
      </header>
      {stage === "lines" && (verdict ? <Verdict key={`v${n}`} card={daily.lines[n - 1]} right={today!.picks[n - 1]} onNext={next} /> : (
        <section key={n} className="flex flex-1 flex-col justify-center pb-6">
          <h1 className="mb-5 text-[2.2rem]">Lands or falls flat?</h1>
          <SwipeCard card={daily.lines[n]} onPick={pick} />
        </section>
      ))}
      {stage === "comeback" && <ComebackRound c={daily.comeback!} onRate={(r) => { saveDaily(day, { comeback: r }); setStage("case"); }} />}
      {stage === "case" && <CaseRound c={daily.story} onDone={() => { saveDaily(day, { done: true }); setStage("end"); }} />}
      {stage === "end" && <End daily={daily} picks={today?.picks ?? []} right={right} phrase={path.find((p) => p.id === daily.story.packId)?.phrases[0]?.text} />}
    </main>
  );
}

function Verdict({ card, right, onNext }: { card: LineCard; right: boolean; onNext: () => void }) {
  return (
    <section className="flex flex-1 flex-col" role="status">
      <div className="flex flex-1 flex-col justify-center pb-4">
        <p className={`pop stat text-[4.2rem] ${right ? "text-accent" : "text-ink"}`}>{right ? "Good read." : "Not here."}</p>
        <p className={`mt-6 rounded-card bg-surface p-5 text-[1.1rem] ${card.lands ? "" : "text-ink-muted"}`}><span className="tag mb-1.5 block">{card.lands ? "Lands" : "Falls flat"}</span><Inline text={card.text} /></p>
        {!card.lands && <p className="rise mt-3 rounded-card bg-lens-tint p-5 text-[1.2rem] font-semibold"><span className="tag mb-1.5 block text-accent">Lands</span><Inline text={card.better} /></p>}
        {card.note && <p className="mt-3 text-ink-muted"><Inline text={card.note} /></p>}
      </div>
      <button type="button" autoFocus onClick={onNext} className={buttonClass("primary", "w-full")}>Next</button>
    </section>
  );
}

const SECONDS = 8;
function ComebackRound({ c, onRate }: { c: Comeback; onRate: (r: 0 | 1 | 2) => void }) {
  const [left, setLeft] = useState<number | null>(null); // null = not started, 0 = time
  useEffect(() => {
    if (!left) return;
    const t = setTimeout(() => setLeft((x) => (x ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  useEffect(() => stopSpeaking, []);
  return (
    <section className="flex flex-1 flex-col">
      <div className="relative isolate -mx-5 flex min-h-[52dvh] flex-1 flex-col justify-end overflow-hidden px-5 pb-5 sm:mx-0 sm:rounded-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(`/art/${c.face}.webp`)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-top" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-bg via-bg/60 via-35% to-transparent" />
        <p className="rise mb-3 text-[0.95rem] text-ink"><Inline text={c.scene} /></p>
        <h1 className="rise flex items-end gap-3 text-[2.2rem] normal-case !leading-[1.02] [animation-delay:350ms]">
          <span className="flex-1">“<Inline text={c.says} />”</span>
          <button type="button" onClick={() => { void speak(plain(c.says), 1, c.face); }} aria-label="Hear it" className="grid size-11 shrink-0 place-items-center rounded-full bg-surface-muted text-accent"><Volume2 size={20} aria-hidden /></button>
        </h1>
      </div>
      <div className="pt-4">
        {left === null ? (
          <button type="button" onClick={() => setLeft(SECONDS)} className={buttonClass("primary", "w-full")}>Answer out loud · {SECONDS} sec</button>
        ) : left > 0 ? (
          <button type="button" onClick={() => setLeft(0)} aria-label="I’ve answered" className="relative flex min-h-[112px] w-full items-center justify-center overflow-hidden rounded-card bg-surface">
            <span aria-hidden className="absolute inset-y-0 left-0 bg-accent/25 transition-[width] duration-1000 ease-linear" style={{ width: `${((left - 1) / SECONDS) * 100}%` }} />
            <span className="stat relative text-[3.6rem] text-accent">{left}</span>
            <span className="tag absolute bottom-2.5">Tap when you’ve said it</span>
          </button>
        ) : (
          <div className="rise">
            <p className="mb-4 rounded-card bg-lens-tint p-5 text-[1.2rem] font-semibold"><span className="tag mb-1.5 block text-accent">What lands</span><Inline text={c.good} /></p>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="How did yours go?">
              {(["Froze", "Nearly", "Had it"] as const).map((l, i) => (
                <button key={l} type="button" onClick={() => onRate(i as 0 | 1 | 2)} className={buttonClass(i === 2 ? "primary" : "secondary", "!px-2")}>{l}</button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function CaseRound({ c, onDone }: { c: Case; onDone: () => void }) {
  const [i, setI] = useState(0);
  const last = i >= c.beats.length;
  const [reading, setReading] = useState(false);
  // Listening: she reads the beat, and the story moves on by itself.
  useEffect(() => {
    if (!reading) return;
    let live = true;
    void speak(plain(last ? c.lesson : c.beats[i])).then((heard) => {
      if (!live || !heard) return;
      if (last) setReading(false);
      else setI(i + 1);
    });
    return () => {
      live = false;
      stopSpeaking();
    };
  }, [reading, i, last, c]);
  return (
    <section className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col justify-center py-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="tag text-accent">Composite story</p>
          <button type="button" aria-pressed={reading} aria-label="Listen to this story" onClick={() => setReading(!reading)} className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[0.9rem] font-bold ${reading ? "bg-accent text-accent-ink" : "bg-surface-muted text-accent hover:bg-line"}`}>
            {reading ? <Square size={14} fill="currentColor" aria-hidden /> : <Volume2 size={17} aria-hidden />} {reading ? "Stop" : "Listen"}
          </button>
        </div>
        <h1 className="mb-7 text-[2.4rem]">{c.title}</h1>
        <div aria-live="polite" className="space-y-3">
          {c.beats.slice(0, i + 1).map((b, k) => <p key={k} className={`rise text-[1.15rem] leading-relaxed transition-colors duration-300 ${k === i ? "text-ink" : "text-ink-muted"}`}><Inline text={b} /></p>)}
          {last && <p className="pop !mt-6 rounded-card bg-lens-tint p-5 text-[1.25rem] font-semibold leading-snug"><Inline text={c.lesson} /></p>}
        </div>
      </div>
      <button type="button" autoFocus onClick={() => (last ? onDone() : setI(i + 1))} className={`${buttonClass("primary", "w-full")} sticky bottom-4`}>{last ? "Finish" : i === c.beats.length - 1 ? "So?" : "Go on"}</button>
    </section>
  );
}

function End({ daily, picks, right, phrase }: { daily: Daily; picks: boolean[]; right: number; phrase?: string }) {
  const saved = useKey<SavedPhrase[]>("bp_phrases", []) ?? [];
  const missed = daily.lines.find((_, i) => picks[i] === false);
  const on = saved.some((x) => x.text === phrase && x.packId === daily.story.packId);
  const row = (label: string, body: ReactNode) => <div className="rounded-card bg-surface p-5"><p className="tag mb-1.5">{label}</p>{body}</div>;
  return (
    <section className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col justify-center gap-3 py-4">
        <h1 className="text-[2.2rem] text-accent">Done for today</h1>
        <p className="pop stat text-[7.5rem] !leading-[0.8]">{right}<span className="text-[2.6rem] text-ink-muted">/{LINES}</span></p>
        <div className="my-4"><WeekDots /></div>
        {phrase && row("Use it before tonight", (
          <div className="flex items-center gap-3">
            <p className="flex-1 text-[1.15rem] font-semibold"><Inline text={phrase} /></p>
            <button type="button" aria-pressed={on} aria-label={on ? "Saved to My Phrases — tap to remove" : "Save to My Phrases"} onClick={() => togglePhrase({ text: phrase, packId: daily.story.packId })} className={`grid size-11 shrink-0 place-items-center ${on ? "text-accent" : "text-ink-muted"}`}><Star size={20} fill={on ? "currentColor" : "none"} aria-hidden /></button>
          </div>
        ))}
        {missed
          ? row("This one caught you", <Link href={`/lesson/${missed.packId}`} className="flex items-center justify-between gap-3 text-[1.15rem] font-semibold hover:underline underline-offset-4">{missed.topic}<span aria-hidden className="text-accent">→</span></Link>)
          : <p className="flex items-center gap-2 font-semibold text-accent"><Check size={18} aria-hidden /> Every line read right.</p>}
      </div>
      <Link href="/today" className={buttonClass("primary", "w-full")}>Today</Link>
    </section>
  );
}
