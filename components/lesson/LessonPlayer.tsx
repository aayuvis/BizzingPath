"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Lock, Star, Volume2, X } from "lucide-react";
import type { LessonPack } from "@/lib/content/schemas";
import { Inline } from "@/components/content/Inline";
import { HookChoice } from "@/components/lesson/HookChoice";
import { buttonClass } from "@/components/ui/Button";
import { buildSteps, blocked, quizScore, SECTION, type Step } from "@/lib/lesson/steps";
import {
  addDrills,
  commitChallenge,
  DRILL_DAYS,
  getLesson,
  rateCheckpoint,
  setLesson,
  togglePhrase,
  useKey,
  type Challenge,
  type CheckpointRating,
  type LessonProgress,
  type SavedPhrase,
} from "@/lib/lesson/state";
import { useActiveTime } from "@/lib/lesson/useActive";
import { positionOf, savePosition } from "@/lib/store";
import { usePath } from "@/lib/usePath";
import { AxisGain } from "@/components/presence/PresenceMap";
import { Listen } from "@/components/speech/Listen";
import { cardSaid, doSaid, storySaid } from "@/lib/speech/clips";
import { plain, speak, stopSpeaking } from "@/lib/speech/device";
import { dayNumber } from "@/lib/today";

export interface LessonMeta {
  itemNoun: string;
  levelLabel: string;
}

/** Cards already read in a coffee break are not repeated: open on the next one. */
function startStep(packId: string, steps: Step[]) {
  const done = positionOf(packId);
  const i = done ? steps.findIndex((s) => s.kind === "card" && s.i === done) : 0;
  return Math.max(0, i);
}

/**
 * The lesson player (BUILD.md §6.4): one idea per screen, a progress bar, the one
 * primary action at the bottom, and every step saved as you go so leaving and
 * coming back — here or on another device — resumes exactly where you were.
 */
export function LessonPlayer({ pack, meta }: { pack: LessonPack; meta: LessonMeta }) {
  const router = useRouter();
  const steps = useMemo(() => buildSteps(pack), [pack]);
  const [p, setP] = useState<LessonProgress | null>(null);
  useActiveTime(true);
  const where = usePath();

  // Resume (once): the saved step, answers, reveals.
  useEffect(() => {
    const saved = getLesson(pack.id);
    // Practice opens a lesson on its rehearsal; the kept place is not touched until you move on.
    const jump = new URLSearchParams(location.search).get("at") === "practice" ? steps.findIndex((s) => s.kind === "practice") : -1;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from the device
    setP(
      jump >= 0
        ? { ...saved, done: false, steps: steps.length, step: jump, answers: saved?.answers ?? {}, revealed: saved?.revealed ?? 1, flipped: saved?.flipped ?? [] }
        : saved && !saved.done
        ? { ...saved, steps: steps.length, step: Math.min(saved.step, steps.length - 1) }
        : { ...saved, done: false, step: saved?.done ? 0 : startStep(pack.id, steps), steps: steps.length, answers: {}, revealed: 1, flipped: [] }, // again: the completion (completedAt) stays
    );
  }, [pack.id, steps]);

  const update = useCallback(
    (patch: Partial<LessonProgress>) => {
      if (!p) return;
      const nxt = { ...p, ...patch };
      setP(nxt);
      setLesson(pack.id, nxt);
    },
    [p, pack.id],
  );

  const step = p ? steps[p.step] : null;
  const isBlocked = !!(p && step && blocked(step, pack, p.answers));
  const compareLeft = step?.kind === "compare" && (p?.revealed ?? 1) < (pack.compare?.rows.length ?? 0);

  const finish = useCallback(() => {
    if (!p) return;
    const s = quizScore(pack, p.answers);
    update({ done: true, completedAt: Date.now(), quizRight: s.right, quizTotal: s.total, step: steps.length - 1 });
  }, [p, pack, update, steps.length]);

  const next = useCallback(() => {
    if (!p || !step || isBlocked) return;
    stopSpeaking();
    if (compareLeft) return update({ revealed: (p.revealed ?? 1) + 1 });
    if (p.step >= steps.length - 1) return finish();
    update({ step: p.step + 1 });
    // Coffee breaks carry on from here, when this is the lesson you are on.
    if (where.ready && where.at.packId === pack.id && (step.kind === "card" || step.kind === "quiz")) {
      const { cardsDone, quizDone } = where.at;
      savePosition({ packId: pack.id, cardsDone: step.kind === "card" ? Math.max(cardsDone, step.i + 1) : cardsDone, quizDone: step.kind === "quiz" ? Math.max(quizDone, step.i + 1) : quizDone });
    }
  }, [p, step, isBlocked, compareLeft, steps.length, update, finish, where, pack.id]);
  const back = useCallback(() => {
    if (!p || p.step === 0) return;
    stopSpeaking();
    update({ step: p.step - 1 });
  }, [p, update]);

  // Reaching the drills screen adds them to Today (§6.4 "Automatic").
  useEffect(() => {
    if (step?.kind === "drills") addDrills(pack.id, dayNumber());
  }, [step?.kind, pack.id]);

  const answer = useCallback(
    (i: number) => {
      if (!p || step?.kind !== "quiz") return;
      const q = pack.quiz[step.i];
      if (p.answers[q.id] !== undefined) return;
      update({ answers: { ...p.answers, [q.id]: i } });
    },
    [p, step, pack, update],
  );

  // Keys: Enter / → next, ← back, Esc out, 1–9 answer, Space flips.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === "ArrowRight" || (e.key === "Enter" && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement))) {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") back();
      else if (e.key === "Escape") router.push("/today");
      else if (step?.kind === "quiz" && /^[1-9]$/.test(e.key)) answer(Number(e.key) - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, back, answer, step, router]);

  // Swipe: left = next, right = back (cards are "swipeable", §6.4).
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => (touch.current = { x: e.clientX, y: e.clientY });
  const onPointerUp = (e: React.PointerEvent) => {
    const t = touch.current;
    touch.current = null;
    if (!t || e.pointerType === "mouse") return;
    const dx = e.clientX - t.x;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(e.clientY - t.y)) (dx < 0 ? next : back)();
  };

  if (!p || !step) return <div className="min-h-dvh bg-bg" aria-busy="true" />;
  if (p.done) return <Finish pack={pack} p={p} onAgain={() => update({ done: false, step: 0, answers: {}, revealed: 1, flipped: [] })} />;

  const label = isBlocked
    ? "Choose an answer"
    : compareLeft
      ? "Next row"
      : p.step === steps.length - 1
        ? "Finish lesson"
        : "Continue";

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="sticky top-0 z-10 bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-[760px] items-center gap-3 px-5 pb-2 pt-3">
          <Link href="/today" aria-label="Leave — your place is kept" className="-ml-2 rounded-control p-2 text-ink-muted hover:text-ink">
            <X size={22} aria-hidden />
          </Link>
          <div className="flex-1">
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="tag text-accent">{SECTION[step.kind]}</span>
              <span className="stat text-[1.05rem] text-ink-muted">
                {p.step + 1}<span className="text-[0.8rem]">/{steps.length}</span>
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted" role="progressbar" aria-label="Lesson progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={p.step + 1}>
              <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${((p.step + 1) / steps.length) * 100}%` }} />
            </div>
          </div>
        </div>
        {pack.privateScreens && (
          <p className="mx-auto flex max-w-[760px] items-center gap-1.5 px-5 pb-2 text-[0.78rem] text-ink-muted">
            <Lock size={13} aria-hidden /> Private lesson · not shareable
          </p>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col px-5 pb-6 pt-6" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
        <div className="flex-1" key={p.step}>
          <StepView step={step} pack={pack} p={p} meta={meta} update={update} answer={answer} />
        </div>
        <div className="sticky bottom-0 -mx-5 mt-8 flex gap-2 bg-gradient-to-t from-bg via-bg to-transparent px-5 pb-[max(env(safe-area-inset-bottom),14px)] pt-5">
          {p.step > 0 && (
            <button type="button" onClick={back} className={buttonClass("secondary", "px-4")} aria-label="Back">
              ←
            </button>
          )}
          <button type="button" onClick={next} disabled={isBlocked} className={buttonClass("primary", "flex-1")}>
            {label}
          </button>
        </div>
      </main>
    </div>
  );
}

const H1 = ({ children }: { children: React.ReactNode }) => <h1 className="mb-5 text-[2.1rem] lg:text-[2.6rem]">{children}</h1>;
const Body = ({ children }: { children: React.ReactNode }) => <div className="space-y-3.5 text-[1.05rem] leading-relaxed">{children}</div>;

export function StepView({
  step,
  pack,
  p,
  meta,
  update,
  answer,
}: {
  step: Step;
  pack: LessonPack;
  p: LessonProgress;
  meta?: LessonMeta;
  update: (x: Partial<LessonProgress>) => void;
  answer: (i: number) => void;
}) {
  const [open, setOpen] = useState(false);
  switch (step.kind) {
    case "private":
      return (
        <article className="flex h-full flex-col justify-center">
          <Lock size={34} className="mb-5 text-accent" aria-hidden />
          <H1>Things nobody tells you, said privately.</H1>
          <p className="text-ink-muted">{pack.title}</p>
        </article>
      );

    case "hook":
      return (
        <article>
          <p className="tag mb-3">
            {meta ? `${meta.itemNoun} ${pack.itemId} · ${meta.levelLabel}` : "Where we are"}
          </p>
          <H1>{pack.title}</H1>
          {pack.hook.quote && (
            <blockquote className="rounded-card bg-surface p-5 text-[1.15rem] leading-relaxed">
              <Inline text={pack.hook.quote} />
            </blockquote>
          )}
          {pack.hook.prompt && <HookChoice packId={pack.id} prompt={<Inline text={pack.hook.prompt} />} options={pack.hook.buttons} />}
        </article>
      );

    case "card": {
      const c = pack.cards[step.i];
      return (
        <article>
          <div className="mb-3 flex items-center justify-between">
            <p className="tag">
              Card {step.i + 1} of {pack.cards.length}
            </p>
            <Listen key={step.i} label="Listen to this card" lines={[cardSaid(pack, step.i), doSaid(pack, step.i)].filter((x) => x !== null)} />
          </div>
          <H1>
            <Inline text={c.title.replace(/\.$/, "")} />
          </H1>
          <Body>
            {c.body.map((b, i) => (
              <p key={i}>
                <Inline text={b} />
              </p>
            ))}
            {c.bullets.length > 0 && (
              <ul className="space-y-2">
                {c.bullets.map((b, i) => (
                  <li key={i} className="flex gap-3">
                    <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
                    <span>
                      <Inline text={b} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {c.table && <Table columns={c.table.columns} rows={c.table.rows} />}
          </Body>
          {c.whatToDo && (
            <div className="mt-6 overflow-hidden rounded-card bg-lens-tint">
              <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex w-full items-center justify-between px-5 py-4 text-left">
                <span className="tag text-accent">What to do</span>
                <span aria-hidden className="stat text-[1.4rem] text-accent">
                  {open ? "−" : "+"}
                </span>
              </button>
              {open && (
                <p className="px-5 pb-5 text-[1.05rem]">
                  <Inline text={c.whatToDo} />
                </p>
              )}
            </div>
          )}
        </article>
      );
    }

    case "compare": {
      const cmp = pack.compare!;
      const shown = Math.min(p.revealed ?? 1, cmp.rows.length);
      return (
        <article>
          <H1>{cmp.kind === "their-norm" ? "Their norm vs yours" : "Back home vs here"}</H1>
          <Table columns={cmp.columns} rows={cmp.rows.slice(0, shown)} />
          <p className="tag mt-4">
            {shown} of {cmp.rows.length}
          </p>
        </article>
      );
    }

    case "phrases":
      return <Phrases pack={pack} />;

    case "beforeAfter": {
      const flipped = new Set(p.flipped ?? []);
      return (
        <article>
          <H1>How it’s read here</H1>
          <ul className="space-y-3">
            {pack.beforeAfter.map((b, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => !flipped.has(i) && update({ flipped: [...flipped, i] })}
                  aria-pressed={flipped.has(i)}
                  className={`w-full rounded-card p-5 text-left transition-colors ${flipped.has(i) ? "bg-lens-tint" : "bg-surface hover:bg-surface-muted"}`}
                >
                  <span className="tag mb-1 block">Before</span>
                  <span className="block text-[1.05rem]">
                    <Inline text={b.before} />
                  </span>
                  {flipped.has(i) ? (
                    <>
                      <span className="tag mb-1 mt-4 block text-accent">After</span>
                      <span className="block text-[1.05rem]">
                        <Inline text={b.after} />
                      </span>
                      {b.note && (
                        <span className="mt-2 block text-[0.92rem] text-ink-muted">
                          <Inline text={b.note} />
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="mt-3 block text-[0.85rem] font-bold uppercase tracking-[0.08em] text-accent">Tap to flip →</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </article>
      );
    }

    case "story":
      return (
        <article>
          <div className="mb-3 flex items-center justify-between">
            <p className="tag">Composite story</p>
            <Listen label="Listen to this story" lines={storySaid(pack)} />
          </div>
          <H1>{pack.story.title}</H1>
          {pack.story.videoUrl && <video src={pack.story.videoUrl} controls className="mb-5 w-full rounded-card" />}
          <Body>
            {pack.story.body.map((b, i) => (
              <p key={i}>
                <Inline text={b} />
              </p>
            ))}
          </Body>
          {pack.story.lesson && (
            <p className="mt-6 rounded-card bg-lens-tint p-5 text-[1.1rem] font-semibold">
              <Inline text={pack.story.lesson} />
            </p>
          )}
        </article>
      );

    case "quiz": {
      const q = pack.quiz[step.i];
      const chosen = p.answers[q.id];
      const done = chosen !== undefined;
      return (
        <article>
          <p className="tag mb-3">
            Question {step.i + 1} of {pack.quiz.length}
          </p>
          <h1 className="mb-6 text-[1.9rem] normal-case lg:text-[2.2rem]">
            <Inline text={q.question} />
          </h1>
          <ul className="space-y-2.5">
            {q.options.map((o, i) => {
              const right = i === q.answerIndex;
              const tone = !done ? "bg-surface hover:bg-surface-muted" : right ? "bg-lens-tint ring-2 ring-accent" : i === chosen ? "bg-surface ring-2 ring-danger" : "bg-surface opacity-50";
              return (
                <li key={i}>
                  <button type="button" disabled={done} onClick={() => answer(i)} className={`flex min-h-14 w-full items-center gap-4 rounded-card px-4 py-3.5 text-left text-[1.02rem] ${tone}`}>
                    <span className={`stat grid size-8 shrink-0 place-items-center rounded-full text-[1.1rem] ${done && right ? "bg-accent text-accent-ink" : "bg-surface-muted text-ink-muted"}`}>
                      {done && right ? <Check size={16} aria-label="Right answer" /> : i + 1}
                    </span>
                    <Inline text={o} />
                  </button>
                </li>
              );
            })}
          </ul>
          <p role="status" className="mt-5 min-h-6">
            {done && (chosen === q.answerIndex ? <span className="stat mr-2 text-[1.3rem] text-accent">RIGHT.</span> : <span className="stat mr-2 text-[1.3rem]">HOW IT’S READ HERE:</span>)}
            {done && q.why && (
              <span className="text-ink-muted">
                <Inline text={q.why} />
              </span>
            )}
          </p>
        </article>
      );
    }

    case "practice":
      return pack.roleplay ? (
        <article>
          <p className="tag mb-3">Role-play brief</p>
          <H1>Rehearse it</H1>
          <dl className="grid gap-3 sm:grid-cols-2">
            <Field label="Scene" text={pack.roleplay.scene} wide />
            <Field label="Your goal" text={pack.roleplay.goal} />
            {pack.roleplay.persona && <Field label="You’re talking to" text={pack.roleplay.persona} />}
            {pack.roleplay.twist && <Field label="Twist" text={pack.roleplay.twist} />}
            {pack.roleplay.pass && <Field label="You pass when" text={pack.roleplay.pass} />}
          </dl>
          {pack.roleplay.openingLine && (
            <button type="button" onClick={() => speak(plain(pack.roleplay!.openingLine!))} className={buttonClass("secondary", "mt-5")}>
              <Volume2 size={18} aria-hidden /> Hear the opening line
            </button>
          )}
          <p className="mt-5 text-[0.92rem] text-ink-muted">The live, scored role-play arrives soon. Run it out loud once now.</p>
        </article>
      ) : (
        <article>
          <p className="tag mb-3">Drill</p>
          <H1>Do the drill</H1>
          <Body>
            {pack.drill?.text.map((t, i) => (
              <p key={i}>
                <Inline text={t} />
              </p>
            ))}
          </Body>
        </article>
      );

    case "drills":
      return (
        <article>
          <p className="tag mb-3 text-accent">Added to Today · next {DRILL_DAYS} days</p>
          <H1>{pack.dailyDrillsHeading || "Daily drills"}</H1>
          <ol className="space-y-2.5">
            {pack.dailyDrills.map((d, i) => (
              <li key={i} className="flex gap-4 rounded-card bg-surface p-4">
                <span className="stat text-[1.6rem] text-accent">{i + 1}</span>
                <span className="pt-1">
                  <Inline text={d} />
                </span>
              </li>
            ))}
          </ol>
        </article>
      );

    case "assignment":
      return <Assignment pack={pack} />;

    case "checkpoint":
      return <CheckpointView pack={pack} />;
  }
}

function Field({ label, text, wide }: { label: string; text: string; wide?: boolean }) {
  return (
    <div className={`rounded-card bg-surface p-4 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="tag mb-1">{label}</dt>
      <dd>
        <Inline text={text} />
      </dd>
    </div>
  );
}

const COLS: Record<number, string> = { 2: "lg:grid-cols-2", 3: "lg:grid-cols-3", 4: "lg:grid-cols-4" };

/** Stacked pairs on a phone; the full table as a grid on desktop (§6.4). */
function Table({ columns, rows }: { columns: string[]; rows: string[][] }) {
  return (
    <div className="space-y-2.5">
      {rows.map((r, i) => (
        <div key={i} className={`grid gap-px overflow-hidden rounded-card bg-line ${COLS[r.length] ?? ""}`}>
          {r.map((c, j) => (
            <div key={j} className={`px-4 py-3 ${j === r.length - 1 && r.length > 1 ? "bg-lens-tint" : "bg-surface"}`}>
              <p className={`tag mb-0.5 ${j === r.length - 1 && r.length > 1 ? "text-accent" : ""}`}>{columns[j]}</p>
              <p>
                <Inline text={c} />
              </p>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Phrases({ pack }: { pack: LessonPack }) {
  const saved = useKey<SavedPhrase[]>("bp_phrases", []) ?? [];
  const has = (t: string) => saved.some((s) => s.text === t && s.packId === pack.id);
  return (
    <article>
      <H1>{pack.phrasesHeading || "Phrases to use"}</H1>
      <ul className="space-y-2">
        {pack.phrases.map((ph, i) => {
          const on = has(ph.text);
          return (
            <li key={i} className="flex items-start gap-2 rounded-card bg-surface p-3 pl-4">
              <div className="min-w-0 flex-1 py-1">
                <p className="text-[1.05rem] font-medium">
                  <Inline text={ph.text} />
                </p>
                {ph.note && (
                  <p className="mt-0.5 text-[0.88rem] text-ink-muted">
                    <Inline text={ph.note} />
                  </p>
                )}
              </div>
              <button type="button" onClick={() => speak(plain(ph.text))} aria-label={`Hear: ${plain(ph.text)}`} className="grid size-11 shrink-0 place-items-center rounded-control text-ink-muted hover:bg-surface-muted hover:text-ink">
                <Volume2 size={19} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => togglePhrase({ text: ph.text, packId: pack.id })}
                aria-pressed={on}
                aria-label={on ? "Saved to My Phrases — tap to remove" : "Save to My Phrases"}
                className={`grid size-11 shrink-0 place-items-center rounded-control hover:bg-surface-muted ${on ? "text-accent" : "text-ink-muted"}`}
              >
                <Star size={19} aria-hidden fill={on ? "currentColor" : "none"} />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="tag mt-4">{saved.length} saved in My Phrases</p>
    </article>
  );
}

function Assignment({ pack }: { pack: LessonPack }) {
  const all = useKey<Record<string, Challenge>>("bp_challenges", {}) ?? {};
  const c = all[pack.id];
  return (
    <article>
      <p className="tag mb-3">{pack.assignment.heading}</p>
      <H1>This week</H1>
      <div className="rounded-card bg-surface p-5 text-[1.1rem]">
        {pack.assignment.text.map((t, i) => (
          <p key={i} className={i ? "mt-3" : ""}>
            <Inline text={t} />
          </p>
        ))}
      </div>
      {c ? (
        <p className="mt-5 flex items-center gap-2 font-semibold text-accent" role="status">
          <Check size={18} aria-hidden /> Committed. It’s on Today until you log it.
        </p>
      ) : (
        <button type="button" onClick={() => commitChallenge(pack.id, Date.now())} className={buttonClass("secondary", "mt-5 w-full ring-2 ring-accent")}>
          I commit
        </button>
      )}
    </article>
  );
}

/** The rating row, here and on Today when the 30 days are up. */
export function CheckpointScale({ pack, blank = false }: { pack: LessonPack; blank?: boolean }) {
  const all = useKey<Record<string, CheckpointRating>>("bp_checkpoints", {}) ?? {};
  const { scale } = pack.checkpoint;
  const words = scale.some((x) => !/^\d+$/.test(x));
  return (
    <div className={words ? "grid grid-cols-2 gap-2 sm:grid-cols-4" : "grid gap-2"} style={words ? undefined : { gridTemplateColumns: `repeat(${scale.length}, minmax(0, 1fr))` }} role="group" aria-label="Your rating">
      {scale.map((x, i) => {
        const on = !blank && all[pack.id]?.rating === i;
        return (
          <button key={x} type="button" aria-pressed={on} onClick={() => rateCheckpoint(pack.id, i, scale.length, Date.now())}
            className={`min-h-14 rounded-control px-2 font-bold ${words ? "text-[0.95rem]" : "stat text-[1.5rem]"} ${on ? "bg-accent text-accent-ink" : "bg-surface-muted hover:bg-line"}`}>
            {x}
          </button>
        );
      })}
    </div>
  );
}

function CheckpointView({ pack }: { pack: LessonPack }) {
  const cp = pack.checkpoint;
  if (cp.kind === "automatic")
    return (
      <article>
        <p className="tag mb-3">Checkpoint · measured by the app</p>
        <H1>
          <Inline text={cp.question} />
        </H1>
        {cp.note && (
          <p className="text-ink-muted">
            <Inline text={cp.note} />
          </p>
        )}
      </article>
    );
  return (
    <article>
      <p className="tag mb-3">Checkpoint · we’ll ask again in 30 days</p>
      <h1 className="mb-6 text-[1.9rem] normal-case lg:text-[2.2rem]">
        <Inline text={cp.question} />
      </h1>
      <CheckpointScale pack={pack} />
      {cp.proof && (
        <p className="mt-4 text-[0.92rem] text-ink-muted">
          Proof: <Inline text={cp.proof} />
        </p>
      )}
    </article>
  );
}

function Finish({ pack, p, onAgain }: { pack: LessonPack; p: LessonProgress; onAgain: () => void }) {
  // The next lesson is the next unfinished one on THEIR plan, not the next in the book.
  const s = usePath();
  const nxt = s.ready ? s.path.find((x) => x.id === s.at.packId && x.itemId !== pack.itemId) : null;
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-center px-5 py-10">
        <p className="tag mb-3 text-accent">Lesson complete</p>
        <h1 className="mb-8 text-[2.6rem] lg:text-[3.4rem]">{pack.title}</h1>
        <div className="mb-8 grid grid-cols-2 gap-3">
          <div className="rounded-card bg-surface p-5">
            <p className="stat text-[3rem] text-accent">
              {p.quizRight ?? 0}
              <span className="text-[1.4rem] text-ink-muted">/{p.quizTotal ?? pack.quiz.length}</span>
            </p>
            <p className="tag mt-1">Questions right</p>
          </div>
          <AxisGain itemId={pack.itemId} />
        </div>
        <div className="flex flex-col gap-2.5">
          {nxt ? (
            <Link href={`/lesson/${nxt.id}`} className={buttonClass("primary", "w-full text-center")}>
              Next: {nxt.title}
            </Link>
          ) : (
            <Link href="/path" className={buttonClass("primary", "w-full")}>Your path</Link>
          )}
          <Link href="/today" className={buttonClass("secondary", "w-full")}>Today</Link>
          <button type="button" onClick={onAgain} className={buttonClass("ghost", "w-full")}>Do it again</button>
        </div>
      </main>
    </div>
  );
}
