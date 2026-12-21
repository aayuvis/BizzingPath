"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { X, Volume2, Check } from "lucide-react";
import type { LessonPack } from "@/lib/content/schemas";
import type { Position, Session, Unit } from "@/lib/sessions/compose";
import { savePosition } from "@/app/session/actions";
import { MOMENT_META } from "@/lib/sessions/compose";
import { Inline } from "@/components/content/Inline";
import { buttonClass, Eyebrow } from "@/components/ui/Button";
import { speak, stopSpeaking, plain } from "@/lib/speech/device";

/**
 * Plays a composed session, one unit per screen (THEME.md UX): a progress bar,
 * one primary action at the bottom, Enter/→ to continue, Esc to leave, 1–4 to
 * answer. Leaving keeps your place on this device; coming back resumes it.
 */
export function SessionPlayer({ session, packs, next: nextAt }: { session: Session; packs: Record<string, LessonPack>; next: Position }) {
  const router = useRouter();
  const key = `bp_session_${session.moment}_${session.packIds[0]}`;
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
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
  // Finishing moves you along the Path (once); the resume point is cleared.
  useEffect(() => {
    if (!done || !restored) return;
    localStorage.removeItem(key);
    void savePosition(nextAt);
  }, [done, restored, key, nextAt]);
  const left = session.units.slice(step).reduce((s, u) => s + u.seconds, 0);
  const quizBlocked = unit?.kind === "quiz" && answers[step] === undefined;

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
      else if (unit?.kind === "beforeAfter" && e.key === " ") {
        e.preventDefault();
        setFlipped((f) => ({ ...f, [step]: true }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, answer, unit, step, router]);

  const quizUnits = useMemo(() => session.units.map((u, i) => [u, i] as const).filter(([u]) => u.kind === "quiz"), [session.units]);
  const correct = quizUnits.filter(([u, i]) => u.kind === "quiz" && answers[i] === packs[u.packId].quiz[u.index].answerIndex).length;

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-[720px] items-center gap-3 px-5 py-3">
          <Link href="/today" aria-label="Leave — your place is kept" className="-ml-2 rounded-control p-2 text-ink-muted hover:text-ink">
            <X size={22} aria-hidden />
          </Link>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-valuemin={0} aria-valuemax={session.units.length} aria-valuenow={step} aria-label="Progress">
            <div className="h-full bg-accent transition-[width] duration-200" style={{ width: `${(step / session.units.length) * 100}%` }} />
          </div>
          <span className="tnum w-16 text-right text-[0.8rem] text-ink-muted">{done ? "Done" : `${Math.max(1, Math.round(left / 60))} min`}</span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col px-5 pb-6 pt-8">
        {done ? (
          <Finish session={session} correct={correct} asked={quizUnits.length} packs={packs} onAgain={() => { localStorage.removeItem(key); setStep(0); setAnswers({}); setFlipped({}); }} />
        ) : (
          <>
            <div className="flex-1" key={step}>
              <UnitView unit={unit} pack={packs[unit.packId]} answered={answers[step]} onAnswer={answer} flipped={!!flipped[step]} onFlip={() => setFlipped((f) => ({ ...f, [step]: true }))} />
            </div>
            <div className="sticky bottom-0 -mx-5 mt-8 bg-gradient-to-t from-bg via-bg to-transparent px-5 pb-[max(env(safe-area-inset-bottom),12px)] pt-4">
              <button type="button" onClick={next} disabled={quizBlocked} className={buttonClass("primary", "w-full")}>
                {quizBlocked ? "Choose an answer" : step === session.units.length - 1 ? "Finish" : "Continue"}
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function UnitView({ unit, pack, answered, onAnswer, flipped, onFlip }: { unit: Unit; pack: LessonPack; answered?: number; onAnswer: (i: number) => void; flipped: boolean; onFlip: () => void }) {
  const [showDo, setShowDo] = useState(false);
  switch (unit.kind) {
    case "hook":
      return (
        <article>
          <Eyebrow className="mb-4">{pack.title}</Eyebrow>
          {pack.hook.quote && (
            <blockquote className="border-l-2 border-brass pl-5 font-display text-[1.45rem] leading-snug tracking-[-0.01em]">
              <Inline text={pack.hook.quote} />
            </blockquote>
          )}
          {pack.hook.prompt && (
            <div className="mt-8">
              <p className="mb-3 font-medium"><Inline text={pack.hook.prompt} /></p>
              <div className="flex flex-wrap gap-2">
                {pack.hook.buttons.map((b) => (
                  <span key={b} className="rounded-control border border-line bg-surface px-4 py-2.5">{b}</span>
                ))}
              </div>
            </div>
          )}
        </article>
      );
    case "card": {
      const c = pack.cards[unit.index];
      return (
        <article>
          <Eyebrow className="mb-3">Card {unit.index + 1} of {pack.cards.length} · {pack.title}</Eyebrow>
          <h1 className="mb-4 text-[1.6rem]"><Inline text={c.title.replace(/\.$/, "")} /></h1>
          <div className="space-y-3 text-[1.02rem]">
            {c.body.map((b, i) => <p key={i}><Inline text={b} /></p>)}
            {c.bullets.length > 0 && <ul className="list-disc space-y-1 pl-5">{c.bullets.map((b, i) => <li key={i}><Inline text={b} /></li>)}</ul>}
            {c.table && <Stacked columns={c.table.columns} rows={c.table.rows} />}
          </div>
          {c.whatToDo && (
            <div className="mt-6 rounded-card border border-line bg-surface">
              <button type="button" onClick={() => setShowDo((v) => !v)} aria-expanded={showDo} className="flex w-full items-center justify-between px-4 py-3 text-left font-semibold">
                What to do <span aria-hidden className="text-accent">{showDo ? "−" : "+"}</span>
              </button>
              {showDo && <p className="border-t border-line px-4 py-3"><Inline text={c.whatToDo} /></p>}
            </div>
          )}
        </article>
      );
    }
    case "compare":
      return (
        <article>
          <Eyebrow className="mb-3">{pack.compare?.kind === "their-norm" ? "Their norm vs yours" : "Back home vs here"}</Eyebrow>
          {pack.compare && <Stacked columns={pack.compare.columns} rows={pack.compare.rows} />}
        </article>
      );
    case "phrase": {
      const p = pack.phrases[unit.index];
      return (
        <article>
          <Eyebrow className="mb-6">Say it aloud</Eyebrow>
          <p className="font-display text-[1.7rem] leading-snug tracking-[-0.01em]">“<Inline text={p.text} />”</p>
          {p.note && <p className="mt-3 text-ink-muted"><Inline text={p.note} /></p>}
          <button type="button" onClick={() => speak(plain(p.text))} className={buttonClass("secondary", "mt-8")}>
            <Volume2 size={18} aria-hidden /> Hear it
          </button>
          <p className="mt-4 text-[0.9rem] text-ink-muted">Say it once out loud, as if to your manager.</p>
        </article>
      );
    }
    case "beforeAfter": {
      const b = pack.beforeAfter[unit.index];
      return (
        <article>
          <Eyebrow className="mb-4">How it’s read here</Eyebrow>
          <div className="rounded-card border border-line bg-surface p-5">
            <p className="mb-1 text-[0.78rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">Before</p>
            <p className="text-[1.1rem]"><Inline text={b.before} /></p>
          </div>
          {flipped ? (
            <div className="mt-3 rounded-card border border-accent bg-lens-tint p-5">
              <p className="mb-1 text-[0.78rem] font-semibold uppercase tracking-[0.1em] text-accent">After</p>
              <p className="text-[1.1rem]"><Inline text={b.after} /></p>
              {b.note && <p className="mt-2 text-[0.92rem] text-ink-muted"><Inline text={b.note} /></p>}
            </div>
          ) : (
            <button type="button" onClick={onFlip} className={buttonClass("secondary", "mt-3 w-full")}>
              Show the version that lands here
            </button>
          )}
        </article>
      );
    }
    case "story":
      return (
        <article>
          <Eyebrow className="mb-3">Composite story</Eyebrow>
          <h1 className="mb-4 text-[1.6rem]">{pack.story.title}</h1>
          <div className="space-y-3 text-[1.02rem]">{pack.story.body.map((b, i) => <p key={i}><Inline text={b} /></p>)}</div>
          {pack.story.lesson && <p className="mt-5 border-l-2 border-brass pl-4 font-semibold"><Inline text={pack.story.lesson} /></p>}
        </article>
      );
    case "quiz": {
      const q = pack.quiz[unit.index];
      const isAnswered = answered !== undefined;
      return (
        <article>
          <Eyebrow className="mb-4">Quick check</Eyebrow>
          <h1 className="mb-6 text-[1.45rem]"><Inline text={q.question} /></h1>
          <ul className="space-y-2.5">
            {q.options.map((o, i) => {
              const right = i === q.answerIndex;
              const chosen = i === answered;
              const tone = !isAnswered
                ? "border-line bg-surface hover:border-accent"
                : right
                  ? "border-accent bg-lens-tint"
                  : chosen
                    ? "border-danger"
                    : "border-line bg-surface opacity-60";
              return (
                <li key={i}>
                  <button type="button" disabled={isAnswered} onClick={() => onAnswer(i)} className={`flex w-full items-center gap-3 rounded-card border px-4 py-3.5 text-left ${tone}`}>
                    <span className="tnum flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-[0.8rem] text-ink-muted">
                      {isAnswered && right ? <Check size={15} className="text-accent" aria-label="Right answer" /> : i + 1}
                    </span>
                    <Inline text={o} />
                  </button>
                </li>
              );
            })}
          </ul>
          <p role="status" className="mt-4 min-h-6">
            {isAnswered && (answered === q.answerIndex ? <span className="font-semibold text-accent">Right.</span> : <span className="font-semibold">Here’s how it’s read here.</span>)}
            {isAnswered && q.why && <span className="text-ink-muted"> <Inline text={q.why} /></span>}
          </p>
        </article>
      );
    }
    case "roleplay":
    case "drill":
      return (
        <article>
          <Eyebrow className="mb-3">{unit.kind === "roleplay" ? "Tonight’s rehearsal" : "Drill"}</Eyebrow>
          <h1 className="mb-4 text-[1.6rem]">{pack.title}</h1>
          {pack.roleplay ? (
            <dl className="space-y-3">
              <div><dt className="text-[0.8rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">Scene</dt><dd><Inline text={pack.roleplay.scene} /></dd></div>
              <div><dt className="text-[0.8rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">Your goal</dt><dd><Inline text={pack.roleplay.goal} /></dd></div>
              {pack.roleplay.persona && <div><dt className="text-[0.8rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">You’re talking to</dt><dd><Inline text={pack.roleplay.persona} /></dd></div>}
            </dl>
          ) : (
            pack.drill?.text.map((t, i) => <p key={i}><Inline text={t} /></p>)
          )}
          <p className="mt-6 rounded-card border border-line bg-surface p-4 text-ink-muted">The live, scored role-play with an AI persona arrives with the role-play engine. For now, rehearse it out loud once.</p>
        </article>
      );
  }
}

const COLS: Record<number, string> = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "sm:grid-cols-4" };

/** Tables read as stacked pairs on a phone, a grid on desktop. */
function Stacked({ columns, rows }: { columns: string[]; rows: string[][] }) {
  return (
    <div className="space-y-2.5">
      {rows.map((r, i) => (
        <div key={i} className={`grid gap-px overflow-hidden rounded-card border border-line bg-line ${COLS[r.length] ?? ""}`}>
          {r.map((c, j) => (
            <div key={j} className={`bg-surface px-4 py-3 ${j === r.length - 1 && r.length > 1 ? "bg-lens-tint" : ""}`}>
              <p className="mb-0.5 text-[0.72rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">{columns[j]}</p>
              <p><Inline text={c} /></p>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Finish({ session, correct, asked, packs, onAgain }: { session: Session; correct: number; asked: number; packs: Record<string, LessonPack>; onAgain: () => void }) {
  const cards = session.units.filter((u) => u.kind === "card").length;
  const meta = MOMENT_META[session.moment];
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1">
        <Eyebrow className="mb-3">{meta.label} · done</Eyebrow>
        <h1 className="mb-4 text-[1.9rem]">That’s {Math.max(1, Math.round(session.seconds / 60))} minutes well spent.</h1>
        <ul className="space-y-1.5 text-ink-muted">
          {cards > 0 && <li>{cards} card{cards > 1 ? "s" : ""} on {packs[session.packIds[0]].title}</li>}
          {asked > 0 && <li className="tnum">{correct} of {asked} questions right</li>}
        </ul>
      </div>
      <div className="mt-8 flex flex-col gap-2.5">
        <Link href="/today" className={buttonClass("primary", "w-full")}>Back to Today</Link>
        <button type="button" onClick={onAgain} className={buttonClass("ghost", "w-full")}>Run it again</button>
      </div>
    </div>
  );
}
