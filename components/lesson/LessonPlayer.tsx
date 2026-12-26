"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Lock, Star, Volume2, X } from "lucide-react";
import { COMPARE_LABEL } from "@/lib/content/labels";
import type { LessonPack } from "@/lib/content/schemas";
import { Inline } from "@/components/content/Inline";
import { HookChoice } from "@/components/lesson/HookChoice";
import { buttonClass } from "@/components/ui/Button";
import { afterFirst, shapeOf } from "@/lib/lesson/shape";
import { Pick } from "@/components/lesson/Pick";
import { Coached, coachOn } from "@/components/lesson/Coached";
import { Rehearse } from "@/components/lesson/Rehearse";
import { Stage } from "@/components/lesson/Stage";
import { WatchStep, type LessonVideos } from "@/components/watch/WatchStep";
import { beatsOf } from "@/lib/daily";
import { buildSteps, blocked, movedStep, pairKey, quizScore, type Step } from "@/lib/lesson/steps";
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
import { LivedIt } from "@/components/founders/NotesView";
import { useAdded, useDone, useJourneyPacks } from "@/components/journey/useJourneys";
import { Piles } from "@/components/tools/Piles";
import { ToolLinks } from "@/components/tools/ToolLinks";
import { LEGAL_NOTE, needsNote } from "@/lib/content/signoff";
import { pilesAt } from "@/lib/tools";
import { isJourney, journeyOf, journeyPackId, nextIn } from "@/lib/journeys";
import { AxisGain } from "@/components/presence/PresenceMap";
import { Listen } from "@/components/speech/Listen";
import { cardSaid, doSaid, lessonLine, storySaid } from "@/lib/speech/clips";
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
export function LessonPlayer({ pack, meta, videos }: { pack: LessonPack; meta: LessonMeta; videos: LessonVideos }) {
  const router = useRouter();
  const watch = videos.films.length + videos.toons.length > 0;
  const steps = useMemo(() => buildSteps(pack, watch), [pack, watch]);
  const [playing, setPlaying] = useState(false); // a video is open: its keys and swipes are its own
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
        ? { ...saved, done: false, steps: steps.length, order: 3, step: jump, answers: saved?.answers ?? {}, revealed: saved?.revealed ?? 1 }
        : saved && !saved.done
        ? { ...saved, steps: steps.length, order: 3, step: saved.order === 3 ? Math.min(saved.step, steps.length - 1) : movedStep(pack, saved.step, watch, saved.order ?? 1) }
        : { ...saved, done: false, step: saved?.done ? 0 : startStep(pack.id, steps), steps: steps.length, order: 3, answers: {}, revealed: 1, beats: 1 }, // again: the completion (completedAt) stays
    );
  }, [pack, steps, watch]);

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
  const storyLeft = step?.kind === "story" && (p?.beats ?? 1) < beatsOf(pack.story.body).length + (pack.story.lesson ? 1 : 0);

  const finish = useCallback(() => {
    if (!p) return;
    const s = quizScore(pack, p.answers);
    update({ done: true, completedAt: Date.now(), quizRight: s.right, quizTotal: s.total, step: steps.length - 1 });
  }, [p, pack, update, steps.length]);

  const next = useCallback(() => {
    if (!p || !step || isBlocked) return;
    if (storyLeft) return update({ beats: (p.beats ?? 1) + 1 });
    stopSpeaking();
    if (compareLeft) return update({ revealed: (p.revealed ?? 1) + 1 });
    if (p.step >= steps.length - 1) return finish();
    update({ step: p.step + 1 });
    // Coffee breaks carry on from here, when this is the lesson you are on.
    if (where.ready && where.at.packId === pack.id && (step.kind === "card" || step.kind === "quiz")) {
      const { cardsDone, quizDone } = where.at;
      savePosition({ packId: pack.id, cardsDone: step.kind === "card" ? Math.max(cardsDone, step.i + 1) : cardsDone, quizDone: step.kind === "quiz" ? Math.max(quizDone, step.i + 1) : quizDone });
    }
  }, [p, step, isBlocked, compareLeft, storyLeft, steps.length, update, finish, where, pack.id]);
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
      if (!p) return;
      if (step?.kind === "beforeAfter" && p.answers[pairKey(step.i)] === undefined && i < 2) return update({ answers: { ...p.answers, [pairKey(step.i)]: i } });
      if (step?.kind !== "quiz") return;
      const q = pack.quiz[step.i];
      if (p.answers[q.id] !== undefined) return;
      update({ answers: { ...p.answers, [q.id]: i } });
    },
    [p, step, pack, update],
  );

  // Keys: Enter / → next, ← back, Esc out, 1–9 answer, Space flips.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (playing) return;
      if (e.target instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === "ArrowRight" || (e.key === "Enter" && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement))) {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") back();
      else if (e.key === "Escape") router.push("/today");
      else if (step?.kind === "quiz" && /^[1-9]$/.test(e.key)) answer(Number(e.key) - 1);
      else if (step?.kind === "beforeAfter" && /^[12]$/.test(e.key)) answer((e.key === "1") === afterFirst(pack.beforeAfter[step.i].before) ? 1 : 0);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, back, answer, step, router, pack, playing]);

  // Swipe: left = next, right = back (cards are "swipeable", §6.4).
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => (touch.current = { x: e.clientX, y: e.clientY });
  const onPointerUp = (e: React.PointerEvent) => {
    const t = touch.current;
    touch.current = null;
    if (!t || playing || e.pointerType === "mouse") return;
    const dx = e.clientX - t.x;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(e.clientY - t.y)) (dx < 0 ? next : back)();
  };

  if (!p || !step) return <div className="min-h-dvh bg-bg" aria-busy="true" />;
  if (p.done) return <Finish pack={pack} p={p} onAgain={() => update({ done: false, step: 0, answers: {}, revealed: 1, beats: 1 })} />;

  const label = isBlocked
    ? step.kind === "quiz" ? "Choose an answer" : "Pick one"
    : compareLeft
      ? "Next row"
      : storyLeft
        ? "Go on"
      : p.step === steps.length - 1
        ? "Finish lesson"
        : "Continue";

  return (
    <Stage pack={pack} kind={step.kind} at={p.step}>
      <header className="absolute inset-x-0 top-0 z-10 lg:sticky lg:bg-bg/95">
        <div className="mx-auto flex max-w-[760px] items-center gap-3 px-5 pb-2 pt-3">
          <Link href="/today" aria-label="Leave — your place is kept" className="-ml-2 grid size-11 place-items-center rounded-full bg-bg/50 hover:bg-surface-muted">
            <X size={22} aria-hidden />
          </Link>
          <div className="flex flex-1 gap-[3px]" role="progressbar" aria-label="Lesson progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={p.step + 1}>
            {steps.map((_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i <= p.step ? "bg-accent" : "bg-ink/25"}`} />)}
          </div>
        </div>
        {pack.privateScreens && (
          <p className="mx-auto flex max-w-[760px] items-center gap-1.5 px-5 pb-2 text-[0.78rem] text-ink">
            <Lock size={13} aria-hidden /> Private lesson · not shareable
          </p>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col px-5 pb-6 lg:px-12 lg:pt-6" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
        <div className="flex flex-1 flex-col lg:justify-center" key={p.step}>
          {step.kind === "watch" ? <WatchStep videos={videos} onPlaying={setPlaying} /> : <StepView step={step} pack={pack} p={p} meta={meta} update={update} answer={answer} />}
        </div>
        <div className="sticky bottom-0 -mx-5 mt-8 flex gap-2 bg-gradient-to-t from-bg via-bg to-transparent px-5 pb-[max(env(safe-area-inset-bottom),14px)] pt-5">
          {p.step > 0 && (
            <button type="button" onClick={back} className={buttonClass("secondary", "px-4")} aria-label="Back">
              ←
            </button>
          )}
          <button type="button" onClick={next} disabled={isBlocked} className={buttonClass(step.kind === "practice" ? "secondary" : "primary", "flex-1")}>
            {label}
          </button>
        </div>
      </main>
    </Stage>
  );
}

const H1 = ({ children }: { children: React.ReactNode }) => <h1 className="mb-5 text-[2.5rem] lg:text-[3.2rem]">{children}</h1>;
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
          <p className="tag rise mb-3 text-accent">
            {isJourney(pack.itemId) ? journeyOf(pack.itemId)?.title : meta ? `${meta.itemNoun} ${pack.itemId} · ${meta.levelLabel}` : "Where we are"}
          </p>
          <h1 className="rise mb-5 text-[3.4rem] !leading-[0.9] lg:text-[4.6rem]">{pack.title}</h1>
          {needsNote(pack) && <p className="-mt-1 mb-5 text-[0.85rem] leading-snug text-ink-muted">{LEGAL_NOTE}</p>}
          {pack.hook.quote && (
            <blockquote className="rise border-l-4 border-accent pl-4 text-[1.2rem] leading-relaxed [animation-delay:200ms]">
              <Inline text={pack.hook.quote} />
            </blockquote>
          )}
          {pack.hook.prompt && <HookChoice packId={pack.id} prompt={<Inline text={pack.hook.prompt} />} options={pack.hook.buttons} />}
        </article>
      );

    case "card": {
      const c = pack.cards[step.i];
      const parts = shapeOf(c.body);
      const piles = pilesAt(pack.itemId, step.i);
      const lines = [cardSaid(pack, step.i), doSaid(pack, step.i)].filter((x) => x !== null);
      let k = 0;
      const wait = () => ({ animationDelay: `${120 + 110 * k++}ms` });
      return (
        <article>
          <div className="mb-3 flex items-center justify-between">
            <p className="tag text-ink">Card {step.i + 1} of {pack.cards.length}</p>
            <Listen key={step.i} label="Listen to this card" lines={lines} />
          </div>
          <H1><Inline text={c.title.replace(/\.$/, "")} /></H1>
          <div className="space-y-4 text-[1.08rem] leading-relaxed">
            {parts.map((x, i) =>
              x.kind === "steps" ? (
                <ol key={i} className="space-y-2">
                  {x.items.map((t, n) => (
                    <li key={n} className="rise flex items-start gap-4 rounded-card bg-surface p-4" style={wait()}>
                      <span className="stat text-[2rem] text-accent">{n + 1}</span>
                      <span className="pt-0.5"><Inline text={t} /></span>
                    </li>
                  ))}
                </ol>
              ) : x.kind === "say" ? (
                <p key={i} className="rise ml-6 rounded-[22px] rounded-br-[6px] bg-accent p-4 px-5 text-[1.2rem] font-semibold leading-snug text-accent-ink" style={wait()}><Inline text={x.text} /></p>
              ) : (
                <p key={i} className={`rise ${x.kind === "lead" ? "text-[1.4rem] font-semibold leading-snug" : "text-ink/80"}`} style={wait()}><Inline text={x.text} /></p>
              ),
            )}
            {c.bullets.length > 0 && (
              <ul className="space-y-2">
                {c.bullets.map((b, i) => <li key={i} className="rise rounded-card border-l-4 border-accent bg-surface p-4" style={wait()}><Inline text={b} /></li>)}
              </ul>
            )}
            {c.table && <Decode key={step.i} columns={c.table.columns} rows={c.table.rows} />}
            {c.whatToDo && (
              <p className="rise rounded-card bg-lens-tint p-5 font-semibold" style={wait()}><span className="tag mb-1.5 block text-accent">What to do</span><Inline text={c.whatToDo} /></p>
            )}
          </div>
          {piles && <div className="mt-6"><Piles tool={piles} hourOnly={piles.piles!.hour === step.i} /></div>}
        </article>
      );
    }

    case "compare": {
      const cmp = pack.compare!;
      const shown = Math.min(p.revealed ?? 1, cmp.rows.length);
      const [cur, ...past] = cmp.rows.slice(0, shown).reverse();
      const last = cmp.columns.length - 1;
      return (
        <article>
          <div className="mb-5 flex items-end justify-between gap-4">
            <h1 className="text-[2.5rem] lg:text-[3.2rem]">{COMPARE_LABEL[cmp.kind]}</h1>
            <span className="stat text-[1.6rem] text-accent">{shown}<span className="text-[1rem] text-ink-muted">/{cmp.rows.length}</span></span>
          </div>
          <div key={shown}>
            {cur.slice(0, last).map((c, j) => (
              <div key={j} className={`rise bg-surface-muted p-5 ${j ? "" : "rounded-t-[22px]"} ${j ? "border-t border-line" : ""}`} style={{ animationDelay: `${j * 100}ms` }}>
                <p className="tag mb-1.5">{cmp.columns[j]}</p>
                <p className={j ? "" : "text-[1.4rem] font-semibold leading-snug"}><Inline text={c} /></p>
              </div>
            ))}
            <div className="rise rounded-b-[22px] bg-accent p-5 text-accent-ink" style={{ animationDelay: `${150 + last * 100}ms` }}>
              <p className="tag mb-1.5 !text-accent-ink">{cmp.columns[last]}</p>
              <p className="text-[1.6rem] font-bold leading-tight"><Inline text={cur[last]} /></p>
            </div>
          </div>
          {past.length > 0 && (
            <ul className="mt-5 divide-y divide-line">
              {past.map((r, i) => (
                <li key={i} className="grid grid-cols-2 gap-4 py-3 text-[0.95rem]"><span className="text-ink-muted"><Inline text={r[0]} /></span><span className="font-semibold"><Inline text={r[last]} /></span></li>
              ))}
            </ul>
          )}
        </article>
      );
    }

    case "phrases":
      return <Phrases pack={pack} />;

    case "beforeAfter":
      return <Pick topic={pack.title} why={pack.meta.score} pair={pack.beforeAfter[step.i]} picked={p.answers[pairKey(step.i)]} onPick={answer} />;

    case "story": {
      const beats = beatsOf(pack.story.body);
      const n = p.beats ?? (p.revealed === 99 ? 99 : 1); // a short session shows the whole story
      return (
        <article>
          <div className="mb-3 flex items-center justify-between">
            <p className="tag text-ink">{pack.story.composite ? "Composite story" : "True story"}</p>
            <Listen label="Listen to this story" lines={storySaid(pack)} onLine={(i) => i > n && update({ beats: i })} />
          </div>
          <H1>{pack.story.title}</H1>
          {pack.story.videoUrl && <video src={pack.story.videoUrl} controls className="mb-5 w-full rounded-card" />}
          <div className="space-y-3.5" aria-live="polite">
            {beats.slice(0, n).map((b, i) => (
              <p key={i} className={`rise leading-relaxed transition-colors duration-500 ${n > beats.length || i === n - 1 ? "text-[1.2rem] text-ink" : "text-[1.08rem] text-ink-muted"}`}><Inline text={b} /></p>
            ))}
          </div>
          {pack.story.lesson && n > beats.length && (
            <p className="pop mt-6 rounded-[22px] bg-accent p-5 text-[1.3rem] font-bold leading-snug text-accent-ink"><Inline text={lessonLine(pack)} /></p>
          )}
        </article>
      );
    }

    case "watch": // the player shows it: it needs the videos
      return null;

    case "quiz": {
      const q = pack.quiz[step.i];
      const chosen = p.answers[q.id];
      const done = chosen !== undefined;
      return (
        <article>
          <div className="mb-4 flex items-center justify-between">
            <p className="tag text-ink">Question {step.i + 1} of {pack.quiz.length}</p>
            <p aria-hidden className="flex gap-1.5">
              {pack.quiz.map((x, i) => <span key={i} className={`size-3 rounded-full ${p.answers[x.id] === undefined ? (i === step.i ? "ring-2 ring-accent" : "bg-surface-muted") : p.answers[x.id] === x.answerIndex ? "bg-accent" : "bg-ink-muted"}`} />)}
            </p>
          </div>
          <h1 className="mb-6 text-[2.1rem] normal-case lg:text-[2.7rem]">
            <Inline text={q.question} />
          </h1>
          <ul className="space-y-2.5">
            {q.options.map((o, i) => {
              const right = i === q.answerIndex;
              const tone = !done ? "bg-surface hover:bg-surface-muted" : right ? "pop bg-accent font-semibold text-accent-ink" : i === chosen ? "bg-surface ring-2 ring-ink-muted" : "bg-surface opacity-40";
              return (
                <li key={i} className="rise" style={{ animationDelay: `${i * 70}ms` }}>
                  <button type="button" disabled={done} onClick={() => { navigator.vibrate?.(12); answer(i); }} className={`flex min-h-16 w-full items-center gap-4 rounded-card px-4 py-4 text-left text-[1.08rem] ${tone}`}>
                    <span className={`stat grid size-8 shrink-0 place-items-center rounded-full text-[1.1rem] ${done && right ? "bg-accent-ink text-accent" : "bg-surface-muted text-ink-muted"}`}>
                      {done && right ? <Check size={16} aria-label="Right answer" /> : i + 1}
                    </span>
                    <Inline text={o} />
                  </button>
                </li>
              );
            })}
          </ul>
          <p role="status" className="mt-5 min-h-6">
            {done && (chosen === q.answerIndex ? <span className="pop stat mr-2 inline-block text-[2.4rem] text-accent">RIGHT.</span> : <span className="stat mr-2 text-[1.3rem]">{q.why ? "HOW IT’S READ HERE:" : "THIS IS HOW IT’S READ HERE."}</span>)}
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
      return pack.roleplay ? (coachOn(pack.id) ? <Coached key={pack.id} pack={pack} /> : <Rehearse key={pack.id} pack={pack} />) : (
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
          <p className="tag mb-3 text-accent">Added to Path · next {DRILL_DAYS} days</p>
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
          <ToolLinks itemId={pack.itemId} />
        </article>
      );

    case "assignment":
      return <Assignment pack={pack} />;

    case "checkpoint":
      return <CheckpointView pack={pack} />;
  }
}

/** "They say → they mean": guess, then tap. One at a time or all, your pace. */
function Decode({ columns, rows }: { columns: string[]; rows: string[][] }) {
  const [open, setOpen] = useState<number[]>([]);
  return (
    <div>
      <p className="mb-2 flex justify-between"><span className="tag">{columns[0]}</span><span className="tag text-accent">Guess, then tap</span></p>
      <ul className="space-y-2">
        {rows.map((r, i) => {
          const on = open.includes(i);
          return (
            <li key={i}>
              <button type="button" aria-expanded={on} onClick={() => !on && setOpen([...open, i])} className={`w-full rounded-card p-4 text-left ${on ? "bg-lens-tint" : "bg-surface hover:bg-surface-muted"}`}>
                <span className="flex items-center justify-between gap-3 font-semibold"><span><Inline text={r[0]} /></span>{!on && <span aria-hidden className="stat text-[1.5rem] text-accent">?</span>}</span>
                {on && r.slice(1).map((c, j) => <span key={j} className="rise mt-2 block"><span className="tag mr-2">{columns[j + 1]}</span><span className="font-semibold text-accent"><Inline text={c} /></span></span>)}
              </button>
            </li>
          );
        })}
      </ul>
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
            <li key={i} className="rise flex items-center gap-3 rounded-[22px] rounded-bl-[6px] bg-surface p-3" style={{ animationDelay: `${i * 70}ms` }}>
              <button type="button" onClick={() => speak(plain(ph.text))} aria-label={`Hear: ${plain(ph.text)}`} className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-accent-ink active:scale-95">
                <Volume2 size={20} aria-hidden />
              </button>
              <div className="min-w-0 flex-1 py-1">
                <p className="text-[1.12rem] font-semibold leading-snug">
                  <Inline text={ph.text} />
                </p>
                {ph.note && (
                  <p className="mt-0.5 text-[0.88rem] text-ink-muted">
                    <Inline text={ph.note} />
                  </p>
                )}
              </div>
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
      <div className="rise rounded-[22px] bg-surface p-5 text-[1.25rem] font-semibold leading-snug">
        {pack.assignment.text.map((t, i) => (
          <p key={i} className={i ? "mt-3" : ""}>
            <Inline text={t} />
          </p>
        ))}
      </div>
      {c ? (
        <p className="pop mt-5 flex items-center gap-2 font-semibold text-accent" role="status">
          <Check size={18} aria-hidden /> Committed. You’ll be asked about it after your cards.
        </p>
      ) : (
        <button type="button" onClick={() => commitChallenge(pack.id, Date.now())} className={buttonClass("secondary", "mt-5 w-full ring-2 ring-accent")}>
          I commit
        </button>
      )}
      <ToolLinks itemId={pack.itemId} />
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
  const onPlan = s.ready ? s.path.find((x) => x.id === s.at.packId && x.itemId !== pack.itemId) : null;
  // A journey lesson goes on to the next one of that journey, or back to its page.
  const added = useAdded() ?? [];
  const done = useDone();
  const j = isJourney(pack.itemId) ? journeyOf(pack.itemId, added) : undefined;
  const packs = useJourneyPacks(!!j);
  const nj = j && nextIn(j, done, pack.itemId);
  const nxt = j ? packs.find((x) => x.itemId === nj) : onPlan;
  return (
    <Stage pack={pack} kind="finish" at={3}>
      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-end px-5 pb-10 lg:justify-center lg:px-12">
        <p className="tag rise mb-3 text-accent">Lesson complete</p>
        <h1 className="rise mb-8 text-[3.2rem] !leading-[0.9] lg:text-[4.4rem]">{pack.title}</h1>
        <div className="pop mb-8 grid grid-cols-2 gap-3">
          <div className="rounded-card bg-surface p-5">
            <p className="stat text-[3rem] text-accent">
              {p.quizRight ?? 0}
              <span className="text-[1.4rem] text-ink-muted">/{p.quizTotal ?? pack.quiz.length}</span>
            </p>
            <p className="tag mt-1">Questions right</p>
          </div>
          {j ? (
            <div className="rounded-card bg-surface p-5">
              <p className="stat text-[3rem] text-accent">{j.lessons.filter((x) => done(journeyPackId(x))).length}<span className="text-[1.4rem] text-ink-muted">/{j.lessons.length}</span></p>
              <p className="tag mt-1">{j.title}</p>
            </div>
          ) : <AxisGain itemId={pack.itemId} />}
        </div>
        <LivedIt item={pack.itemId} />
        <div className="flex flex-col gap-2.5">
          {nxt ? (
            <Link href={`/lesson/${nxt.id}`} className={buttonClass("primary", "w-full text-center")}>
              Next: {nxt.title}
            </Link>
          ) : (
            <Link href={j ? `/journeys/${j.id}` : "/path"} className={buttonClass("primary", "w-full")}>{j ? j.title : "Your path"}</Link>
          )}
          <Link href="/today" className={buttonClass("secondary", "w-full")}>Today</Link>
          <button type="button" onClick={onAgain} className={buttonClass("ghost", "w-full")}>Do it again</button>
        </div>
      </main>
    </Stage>
  );
}
