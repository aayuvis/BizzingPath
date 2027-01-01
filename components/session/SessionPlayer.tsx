"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { X, Volume2 } from "lucide-react";
import type { LessonPack } from "@/lib/content/schemas";
import type { Position, Session, Unit } from "@/lib/sessions/compose";
import { savePosition } from "@/lib/store";
import { markLearned } from "@/lib/lesson/state";
import { useActiveTime } from "@/lib/lesson/useActive";
import { MOMENT_META } from "@/lib/sessions/compose";
import { Inline } from "@/components/content/Inline";
import { StepView } from "@/components/lesson/LessonPlayer";
import { Pick } from "@/components/lesson/Pick";
import { Stage } from "@/components/lesson/Stage";
import { afterFirst } from "@/lib/lesson/shape";
import type { Step } from "@/lib/lesson/steps";
import { buttonClass, Eyebrow, Stat } from "@/components/ui/Button";
import { speak, stopSpeaking, plain } from "@/lib/speech/device";

/**
 * Plays a composed session, one unit per screen (THEME.md UX): a progress bar,
 * one primary action at the bottom, Enter/→ to continue, Esc to leave, 1–4 to
 * answer. Leaving keeps your place on this device; coming back resumes it.
 */
export function SessionPlayer({ session, packs, next: nextAt }: { session: Session; packs: Record<string, LessonPack>; next: Position }) {
  const router = useRouter();
  useActiveTime(true);
  const key = `bp_session_${session.moment}_${session.packIds[0]}`;
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [restored, setRestored] = useState(false);

  // Resume where you left off (interrupt-safe), on this device.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null");
      if (saved && typeof saved.step === "number") {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from storage
        setStep(Math.min(saved.step, session.units.length));
        setAnswers(saved.answers ?? {});
      }
    } catch {}
    setRestored(true);
  }, [key, session.units.length]);
  useEffect(() => {
    if (restored && step < session.units.length) localStorage.setItem(key, JSON.stringify({ step, answers }));
  }, [key, step, answers, restored, session.units.length]);

  const unit = session.units[step];
  const done = step >= session.units.length;

  const left = session.units.slice(step).reduce((s, u) => s + u.seconds, 0);
  const quizBlocked = (unit?.kind === "quiz" || unit?.kind === "beforeAfter") && answers[step] === undefined;

  const next = useCallback(() => {
    stopSpeaking();
    if (!quizBlocked) setStep((s) => Math.min(s + 1, session.units.length));
  }, [quizBlocked, session.units.length]);
  const answer = useCallback((i: number) => setAnswers((a) => (a[step] === undefined ? { ...a, [step]: i } : a)), [step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === "Enter" || e.key === "ArrowRight") {
        if (e.key === "Enter" && e.target instanceof HTMLButtonElement) return; // the focused button handles Enter
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") setStep((s) => Math.max(0, s - 1));
      else if (e.key === "Escape") router.push("/today");
      else if (unit?.kind === "quiz" && /^[1-4]$/.test(e.key)) answer(Number(e.key) - 1);
      else if (unit?.kind === "beforeAfter" && /^[12]$/.test(e.key)) answer((e.key === "1") === afterFirst(packs[unit.packId].beforeAfter[unit.index].before) ? 1 : 0);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, answer, unit, router, packs]);

  const quizUnits = useMemo(() => session.units.map((u, i) => [u, i] as const).filter(([u]) => u.kind === "quiz"), [session.units]);
  const correct = quizUnits.filter(([u, i]) => u.kind === "quiz" && answers[i] === packs[u.packId].quiz[u.index].answerIndex).length;

  // Finishing moves you along the Path; a lesson whose last card and question were here is learned.
  useEffect(() => {
    if (!done || !restored) return;
    localStorage.removeItem(key);
    const first = session.packIds[0];
    if (session.moment !== "evening" && nextAt.packId !== first) markLearned(first, correct, quizUnits.length);
    savePosition(nextAt);
  }, [done, restored, key, nextAt, session, correct, quizUnits.length]);

  const kind = !unit ? "finish" : unit.kind === "phrase" ? "phrases" : unit.kind === "roleplay" || unit.kind === "drill" ? "practice" : unit.kind;
  return (
    <Stage pack={packs[unit?.packId ?? session.packIds[0]]} kind={kind} at={step}>
      <header className="absolute inset-x-0 top-[env(safe-area-inset-top)] z-10 lg:sticky lg:bg-bg/95">
        <div className="mx-auto flex max-w-[760px] items-center gap-3 px-5 py-3">
          <Link href="/today" aria-label="Leave — your place is kept" className="-ml-2 rounded-control p-2 text-ink-muted hover:text-ink">
            <X size={22} aria-hidden />
          </Link>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-valuemin={0} aria-valuemax={session.units.length} aria-valuenow={step} aria-label="Progress">
            <div className="h-full bg-accent transition-[width] duration-200" style={{ width: `${(step / session.units.length) * 100}%` }} />
          </div>
          <span className="stat w-16 text-right text-[1.1rem] text-ink-muted">{done ? "Done" : `${Math.max(1, Math.round(left / 60))} min`}</span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col px-5 pb-6 lg:px-12 lg:pt-6">
        {done ? (
          <Finish session={session} correct={correct} asked={quizUnits.length} packs={packs} onAgain={() => { localStorage.removeItem(key); setStep(0); setAnswers({}); }} />
        ) : (
          <>
            <div className="flex flex-1 flex-col lg:justify-center" key={step}>
              <UnitView unit={unit} pack={packs[unit.packId]} answered={answers[step]} onAnswer={answer} />
            </div>
            <div className="sticky bottom-0 -mx-5 mt-8 bg-gradient-to-t from-bg via-bg to-transparent px-5 pb-[max(env(safe-area-inset-bottom),12px)] pt-4">
              <button type="button" onClick={next} disabled={quizBlocked} className={buttonClass("primary", "w-full")}>
                {quizBlocked ? (unit.kind === "quiz" ? "Choose an answer" : "Pick one") : step === session.units.length - 1 ? "Finish" : "Continue"}
              </button>
            </div>
          </>
        )}
      </main>
    </Stage>
  );
}

function UnitView({ unit, pack, answered, onAnswer }: { unit: Unit; pack: LessonPack; answered?: number; onAnswer: (i: number) => void }) {
  switch (unit.kind) {
    case "phrase": {
      const p = pack.phrases[unit.index];
      return (
        <article>
          <Eyebrow className="mb-6">Say it aloud</Eyebrow>
          <p className="text-[1.9rem] font-semibold leading-tight"><Inline text={p.text} /></p>
          {p.note && <p className="mt-3 text-ink-muted"><Inline text={p.note} /></p>}
          <button type="button" onClick={() => speak(plain(p.text))} className={buttonClass("secondary", "mt-8")}>
            <Volume2 size={18} aria-hidden /> Hear it
          </button>
        </article>
      );
    }
    case "beforeAfter":
      return <Pick topic={pack.title} why={pack.meta.score} pair={pack.beforeAfter[unit.index]} picked={answered} onPick={onAnswer} />;
    default: {
      // Everything else is the lesson player's own screen.
      const step: Step = unit.kind === "card" || unit.kind === "quiz" ? { kind: unit.kind, i: unit.index } : { kind: unit.kind === "roleplay" || unit.kind === "drill" ? "practice" : unit.kind };
      const p = { step: 0, steps: 0, answers: unit.kind === "quiz" && answered !== undefined ? { [pack.quiz[unit.index].id]: answered } : {}, revealed: 99 };
      return <StepView step={step} pack={pack} p={p} update={() => {}} answer={onAnswer} />;
    }
  }
}

function Finish({ session, correct, asked, packs, onAgain }: { session: Session; correct: number; asked: number; packs: Record<string, LessonPack>; onAgain: () => void }) {
  const cards = session.units.filter((u) => u.kind === "card").length;
  const meta = MOMENT_META[session.moment];
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1">
        <p className="tag mb-3 text-accent">{meta.label} · done</p>
        <h1 className="mb-8 text-[2.6rem] lg:text-[3.4rem]">{packs[session.packIds[0]].title}</h1>
        <div className="grid grid-cols-3 gap-3 rounded-card bg-surface p-5">
          <Stat value={Math.max(1, Math.round(session.seconds / 60))} unit="min" label="Session" tone="accent" />
          {cards > 0 && <Stat value={cards} label={cards > 1 ? "Cards" : "Card"} />}
          {asked > 0 && <Stat value={correct} unit={`/${asked}`} label="Right" />}
        </div>
      </div>
      <div className="mt-8 flex flex-col gap-2.5">
        <Link href="/today" className={buttonClass("primary", "w-full")}>Back to Today</Link>
        <button type="button" onClick={onAgain} className={buttonClass("ghost", "w-full")}>Run it again</button>
      </div>
    </div>
  );
}
