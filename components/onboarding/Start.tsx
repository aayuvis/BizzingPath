"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Mic, TrendingUp } from "lucide-react";
import { Brand } from "@/components/brand/Mark";
import { PresenceMap, YourLevel, rungName } from "@/components/presence/PresenceMap";
import { NextPicker } from "@/components/coach/NextPicker";
import { inOrder, MAX_NEXT, type Next } from "@/lib/coach/next";
import { dayNumber } from "@/lib/today";
import { buttonClass } from "@/components/ui/Button";
import { LENS_LABEL } from "@/lib/content/labels";
import { LENSES, type Lens, type LessonPack } from "@/lib/content/schemas";
import { atHome, goalLabel, GOALS, ISSUES, MAX_ISSUES, ROLES, TIMES, type IssueId, type RoleId, type TimeId } from "@/lib/onboarding/config";
import { scenesFor, type Scene } from "@/lib/onboarding/scenes";
import { baseLevel, rungOf, type Answers, type StartLevel } from "@/lib/onboarding/placement";
import { makeProfile, saveProfile } from "@/lib/profile";
import { WHAT } from "@/lib/what";
import { saveNext, skipStart } from "@/lib/lesson/state";
import { fetchPath } from "@/lib/store";

type Draft = { lens?: Lens; time?: TimeId; role?: RoleId; issues: IssueId[]; next: Next[]; scenarios: Record<string, boolean>; picks: Record<string, number> };
const STEPS = 8;

/** Where you are today, in taps: five lists, three scenarios, then your map and plan. */
export function Start() {
  const router = useRouter();
  const [step, setStep] = useState(0), [today] = useState(() => dayNumber());
  const [d, setD] = useState<Draft>({ issues: [], next: [], scenarios: {}, picks: {} });
  const [loaded, setLoaded] = useState<{ lens: Lens; path: LessonPack[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const [level, setLevel] = useState<StartLevel | undefined>();
  useEffect(() => {
    if (!d.lens) return;
    const lens = d.lens;
    let live = true;
    fetchPath(lens).then((path) => live && setLoaded({ lens, path }), () => live && setFailed(true));
    return () => { live = false; };
  }, [d.lens]);
  useEffect(() => {
    window.scrollTo(0, 0); // braces: newer browsers return a promise here, which React would call as a cleanup
  }, [step]);

  const path = loaded && loaded.lens === d.lens ? loaded.path : null;
  const go = (patch: Partial<Draft>) => {
    setD((x) => ({ ...x, ...patch }));
    setStep((s) => s + 1);
  };
  const skip = () => {
    skipStart();
    router.push("/today");
  };

  if (step >= STEPS && path) {
    const answers: Answers = { time: d.time!, role: d.role!, issues: d.issues, goal: (inOrder(d.next)[0]?.id ?? (atHome(d.time!) ? undefined : "land")), scenarios: d.scenarios };
    return <Reveal answers={answers} next={d.next} lens={d.lens!} path={path} level={level} setLevel={setLevel} onBack={() => setStep(STEPS - 1)} />;
  }

  const scene = d.role ? scenesFor(d.role)[step - 5] : undefined;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[640px] flex-col px-5 pb-6 pt-[env(safe-area-inset-top)]">
      <header className="flex h-16 items-center justify-between">
        {step === 0 ? <Brand size={28} /> : (
          <button type="button" onClick={() => setStep((s) => s - 1)} aria-label="Back" className="-ml-2 grid size-11 place-items-center rounded-control text-ink-muted hover:text-ink"><ArrowLeft size={22} aria-hidden /></button>
        )}
        <button type="button" onClick={skip} className="min-h-11 px-2 text-[0.9rem] font-semibold text-ink-muted hover:text-ink">Skip</button>
      </header>
      <div className="mb-8 flex gap-1" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={STEPS} aria-valuenow={step + 1}>
        {Array.from({ length: STEPS }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-accent" : "bg-surface-muted"}`} />)}
      </div>
      <div key={step} className="flex flex-1 flex-col">
        {step === 0 && <List first title="Which country’s work culture do you know best?" options={LENSES.map((l) => ({ id: l, label: LENS_LABEL[l] }))} value={d.lens} onPick={(lens) => { setFailed(false); go({ lens, time: undefined, issues: [], scenarios: {}, picks: {} }); }} />}
        {step === 1 && <List title="How long have you worked in the US?" options={d.lens === "US" ? TIMES.filter((t) => t.id !== "none") : TIMES} value={d.time} onPick={(time) => go({ time, next: [] })} />}
        {step === 2 && <List title="Your role today" options={ROLES} value={d.role} onPick={(role) => go({ role, scenarios: {}, picks: {} })} />}
        {step === 3 && (
          <>
            <h1 className="mb-2 text-[2.4rem] lg:text-[3rem]">What’s in your way?</h1>
            <p className="tag mb-5" aria-live="polite">Pick up to {MAX_ISSUES} · {d.issues.length} picked</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {ISSUES.filter((o) => o.id !== "zones" || d.lens !== "US").map((o) => {
                const on = d.issues.includes(o.id);
                return (
                  <li key={o.id}>
                    <button type="button" aria-pressed={on} disabled={!on && d.issues.length >= MAX_ISSUES}
                      onClick={() => setD((x) => ({ ...x, issues: on ? x.issues.filter((i) => i !== o.id) : [...x.issues, o.id] }))}
                      className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-card px-4 py-3 text-left font-semibold leading-snug disabled:opacity-40 ${on ? "bg-accent text-accent-ink" : "bg-surface enabled:hover:bg-surface-muted"}`}>
                      {o.label}{on && <Check size={18} aria-hidden className="shrink-0" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="sticky bottom-0 mt-auto bg-gradient-to-t from-bg via-bg to-transparent pb-2 pt-5">
              <button type="button" onClick={() => go({})} className={buttonClass("primary", "w-full")}>{d.issues.length ? "Continue" : "None of these"}</button>
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <h1 className="mb-2 text-[2.4rem] lg:text-[3rem]">What’s next for you at work?</h1>
            <p className="tag mb-5" aria-live="polite">Pick up to {MAX_NEXT}, and by when</p>
            <NextPicker today={today} value={d.next} onChange={(next) => setD((x) => ({ ...x, next }))} options={GOALS.filter((g) => g.id !== "land" || !atHome(d.time!)).map((g) => ({ id: g.id, label: goalLabel(g, d.role!) }))} />
            <div className="sticky bottom-0 mt-auto bg-gradient-to-t from-bg via-bg to-transparent pb-2 pt-5">
              <button type="button" onClick={() => go({})} className={buttonClass("primary", "w-full")}>{d.next.length ? "Continue" : "Nothing yet"}</button>
            </div>
          </>
        )}
        {scene && (
          <Situation n={step - 4} scene={scene} picked={d.picks[scene.item]}
            onPick={(i) => setD((x) => ({ ...x, picks: { ...x.picks, [scene.item]: i }, scenarios: { ...x.scenarios, [scene.item]: i === scene.best } }))}
            onNext={() => go({})} />
        )}
        {step >= STEPS && <p role="status" className="text-ink-muted">{failed ? "Couldn’t load your lessons. Check your connection, then go back and try again." : ""}</p>}
      </div>
    </main>
  );
}

/** One situation: pick what you'd do, then see how each answer is read here. The first pick stands. */
function Situation({ n, scene, picked, onPick, onNext }: { n: number; scene: Scene; picked?: number; onPick: (i: number) => void; onNext: () => void }) {
  const done = picked !== undefined;
  return (
    <>
      <p className="tag mb-3 text-accent">Situation {n} of 3 · what you’d really do</p>
      <h1 className="mb-3 !font-sans text-[1.3rem] !font-semibold !normal-case !leading-[1.3] !tracking-normal lg:text-[1.6rem]">{scene.setup}</h1>
      <p className="mb-4 text-[1rem] text-ink-muted" aria-live="polite">{done ? "How each one is read here:" : scene.ask}</p>
      <ul className="grid gap-2">
        {scene.options.map((o, i) => (
          <li key={i}>
            <button type="button" aria-pressed={i === picked} aria-disabled={done} onClick={() => !done && onPick(i)}
              className={`flex min-h-16 w-full flex-col justify-center rounded-card px-4 py-3 text-left text-[1.02rem] font-semibold leading-snug ${i === picked ? "bg-lens-tint ring-2 ring-accent" : `bg-surface ${done ? "" : "hover:bg-surface-muted active:bg-accent active:text-accent-ink"}`}`}>
              <span>{o.text}</span>
              {done && <span className="mt-1 text-[0.92rem] font-normal leading-snug text-ink-muted">{i === scene.best && <b className="text-accent">Works best. </b>}{o.read}</span>}
            </button>
          </li>
        ))}
      </ul>
      {done && (
        <div className="sticky bottom-0 mt-auto bg-gradient-to-t from-bg via-bg to-transparent pb-2 pt-5">
          <button type="button" autoFocus onClick={onNext} className={buttonClass("primary", "w-full")}>Continue</button>
        </div>
      )}
    </>
  );
}

/** `first`: what a new person reads before anything is asked. It says what this is, and the question steps down. */
function List<T extends string>({ first, title, options, value, onPick }: { first?: boolean; title: string; options: readonly { id: T; label: string }[]; value?: T; onPick: (id: T) => void }) {
  return (
    <>
      {first ? (
        <>
          <h1 className="mb-4 text-balance text-[2.7rem] !leading-[0.95] text-accent lg:text-[3.6rem]">{WHAT.title}</h1>
          <ul className="mb-7 grid gap-3 sm:grid-cols-2 sm:gap-5">
            {([[WHAT.language, Mic], [WHAT.career, TrendingUp]] as const).map(([c, Icon]) => (
              <li key={c.name} className="flex gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-control bg-lens-tint text-accent"><Icon size={22} aria-hidden /></span>
                <span><b className="block text-[1.1rem] leading-snug">{c.name}</b><span className="block text-[0.98rem] leading-snug text-ink-muted">{c.text}</span></span>
              </li>
            ))}
          </ul>
          <p className="-mt-3 mb-6 text-[0.98rem] font-semibold leading-snug">{WHAT.by}</p>
          <h2 className="mb-4 !font-sans text-[1.15rem] !font-semibold !normal-case !leading-[1.3] !tracking-normal lg:text-[1.3rem]">{title}</h2>
        </>
      ) : <h1 className="mb-6 text-[2.4rem] lg:text-[3rem]">{title}</h1>}
      <Options two={first} options={options} value={value} onPick={onPick} />
    </>
  );
}
function Options<T extends string>({ options, value, onPick, two }: { two?: boolean; options: readonly { id: T; label: React.ReactNode }[]; value?: T; onPick: (id: T) => void }) {
  return (
    <ul className={`grid gap-2.5 ${two ? "grid-cols-2" : ""}`}>
      {options.map((o) => (
        <li key={o.id}>
          <button type="button" aria-pressed={o.id === value} onClick={() => onPick(o.id)}
            className={`flex min-h-16 w-full items-center rounded-card px-5 py-3.5 text-left text-[1.08rem] font-semibold leading-snug active:bg-accent active:text-accent-ink ${o.id === value ? "bg-lens-tint ring-2 ring-accent" : "bg-surface hover:bg-surface-muted"}`}>
            <span>{o.label}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function Reveal({ answers, next, lens, path, level, setLevel, onBack }: { answers: Answers; next: Next[]; lens: Lens; path: LessonPack[]; level?: StartLevel; setLevel: (l: StartLevel) => void; onBack: () => void }) {
  const router = useRouter();
  const pr = makeProfile(answers, path.map((p) => p.itemId), level);
  const rung = rungOf(answers, pr.startLevel);
  const starts = ([0, 1, 2, 3, 4] as const).filter((l) => path.some((p) => p.level === `L${l}`));
  const base = baseLevel(path.map((p) => p.itemId), pr.startLevel);
  const first = pr.order.slice(0, 3).map((id) => path.find((p) => p.itemId === id)!);
  const save = () => { saveNext(next); saveProfile(pr, lens, (item) => path.find((p) => p.itemId === item)?.id); };
  return (
    <main className="mx-auto w-full max-w-[1040px] px-5 pb-8 pt-[env(safe-area-inset-top)] lg:px-10">
      <header className="flex h-16 items-center">
        <button type="button" onClick={onBack} aria-label="Back" className="-ml-2 grid size-11 place-items-center rounded-control text-ink-muted hover:text-ink"><ArrowLeft size={22} aria-hidden /></button>
      </header>
      <p className="tag mb-2 text-accent">Your start</p>
      <h1 className="mb-6 text-[3rem] lg:text-[4.4rem]">Built around you.</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-card bg-surface p-5">
          <PresenceMap start={pr.start} />
          <p className="mb-6 mt-2 text-center text-[0.85rem] text-ink-muted">An estimate from your answers. Lessons and real use move it.</p>
          <YourLevel level={rung} role={answers.role} items={pr.order} />
          {starts.length > 1 && <details className="mt-4">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-4">Start my lessons somewhere else</summary>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Where your lessons start">
              {starts.map((l) => (
                <button key={l} type="button" aria-pressed={l === base} onClick={() => setLevel(l)}
                  className={`min-h-12 rounded-control px-4 text-[0.95rem] font-bold ${l === base ? "ring-2 ring-accent" : "bg-surface-muted hover:bg-line"}`}>{l === 0 ? "Ground rules" : rungName(l, "manager")}</button>
              ))}
            </div>
          </details>}
        </section>
        <section>
          <h2 className="mb-3 text-[1.7rem]">Your first three</h2>
          <ol className="space-y-2.5">
            {first.map((p, i) => (
              <li key={p.id} className="flex gap-4 rounded-card bg-surface p-5">
                <span className="stat text-[2.6rem] text-accent">{i + 1}</span>
                <span className="min-w-0">
                  <span className="block font-display text-[1.45rem] font-bold uppercase leading-[1.02]">{p.title}</span>
                  {pr.reasons[p.itemId] && <span className="mt-1.5 block text-[0.92rem] text-ink-muted">{pr.reasons[p.itemId]}</span>}
                </span>
              </li>
            ))}
          </ol>
          <p className="tag mt-4">{path.length} lessons on your path</p>
          {starts.length < 5 && <p className="mt-2 text-[0.92rem] text-ink-muted">Open now: {starts.map((l) => (l === 0 ? "the ground rules" : `the ${rungName(l, "manager")} level`)).join(", ").replace(/, ([^,]*)$/, " and $1")}. The Executive level is being written. The films, the full check and the daily cards are open too.</p>}
          <button type="button" onClick={() => { save(); router.push(`/lesson/${first[0].id}`); }} className={buttonClass("primary", "mt-6 w-full")}>Start lesson 1</button>
          <Link href="/today" onClick={save} className={buttonClass("ghost", "mt-1 w-full")}>See my day first</Link>
        </section>
      </div>
    </main>
  );
}
