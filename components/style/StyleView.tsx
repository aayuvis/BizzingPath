"use client";
/** Your work style: the taps, what they came to, reading somebody else, and one page to send. Kept on the device; the other person never is. */
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { NextStrip } from "@/components/library/bits";
import { CopyButton } from "@/components/tools/bits";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { saveStyle, useKey } from "@/lib/lesson/state";
import { ASKS, compare, leans, nextAsk, page, STYLE, STYLE_STEPS, type Lean, type StyleStep } from "@/lib/style";
import { finished, NO_STYLE, stepDone, type StyleLog } from "@/lib/style-log";

const wide = "min-h-14 w-full";
export function StyleView() {
  const log = useKey<StyleLog>("bp_style", NO_STYLE), [at, setAt] = useState<StyleStep | "ask" | null>(null);
  useEffect(() => { const id = new URLSearchParams(location.search).get("step"), s = STYLE_STEPS.find((x) => x.id === id); if (s) queueMicrotask(() => setAt(s.id)); }, []); // a program opens its own step
  useEffect(() => { window.scrollTo(0, 0); }, [at]);
  if (!log) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const mine = leans(log.a), has = finished(log);
  if (at === "ask") return <Asks log={log} done={() => { saveStyle((l) => stepDone(l, "you")); setAt(null); }} leave={() => setAt(null)} />;
  if (!has) return <Intro step={at} begun={Object.keys(log.a).length} start={() => setAt("ask")} />;
  if (at === "them") return <Shell back={() => setAt(null)}><Them mine={mine} /></Shell>;
  if (at === "page") return <Shell back={() => setAt(null)}><MyPage mine={mine} /></Shell>;
  return (
    <div className="mx-auto max-w-[720px]">
      <Mine mine={mine} />
      <NextStrip className="mb-3" room="style" open={(id) => setAt(id as StyleStep)} />
      <ul className="space-y-2.5">
        {STYLE_STEPS.slice(1).map((s) => (
          <li key={s.id}><button type="button" onClick={() => setAt(s.id)} className="flex w-full items-center gap-4 overflow-hidden rounded-card bg-surface pr-5 text-left hover:bg-surface-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset(`/art/scene-${s.photo}.webp`)} alt="" className="h-[112px] w-[104px] shrink-0 object-cover object-[50%_20%]" />
            <span className="min-w-0 flex-1 py-3"><span className="block font-display text-[1.6rem] font-bold uppercase leading-none">{s.title}</span><span className="mt-1.5 block leading-snug text-ink-muted">{s.line}</span></span>
            <ArrowRight size={20} aria-hidden className="shrink-0 text-accent" />
          </button></li>
        ))}
      </ul>
      <p className="mt-6 text-[0.92rem] text-ink-muted">This is a mirror, not a test. It isn’t science, it doesn’t change your score, and nobody should hire with it.</p>
      <button type="button" onClick={() => { saveStyle((l) => ({ ...l, a: {}, done: l.done.filter((x) => x !== "you") })); setAt("ask"); }} className="mt-1 min-h-11 font-semibold underline underline-offset-4">Answer again</button>
    </div>
  );
}

const Shell = ({ back, children }: { back: () => void; children: React.ReactNode }) => (
  <div className="mx-auto max-w-[680px]"><button type="button" onClick={back} className="mb-4 flex min-h-11 items-center gap-2 font-semibold text-ink-muted hover:text-ink"><ArrowLeft size={18} aria-hidden />Your work style</button>{children}</div>
);

function Intro({ step, begun, start }: { step: StyleStep | null; begun: number; start: () => void }) {
  return (
    <section className="relative isolate mx-auto flex min-h-[min(640px,76dvh)] max-w-[720px] flex-col justify-end overflow-hidden rounded-[26px] bg-surface p-6 lg:p-9">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/art/scene-${STYLE_STEPS[0].photo}.webp`)} alt="" className="absolute inset-x-0 top-0 -z-10 h-[72%] w-full object-cover object-[50%_18%]" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-surface from-32% via-surface/70 via-55% to-transparent" />
      <h1 className="text-[3.4rem] !leading-[0.88] lg:text-[4.8rem]">What are you like to work with?</h1>
      <p className="mt-4 text-[1.15rem]">{step && step !== "you" ? "This one starts with you. " : ""}Twenty taps, three minutes. Pick what you’d really do, not what sounds better. Neither side is the good one.</p>
      <button type="button" onClick={start} className={buttonClass("primary", `mt-6 ${wide}`)}>{begun ? `Carry on from ${begun + 1}` : "Start"}</button>
      <p className="mt-3 text-center text-[0.92rem] text-ink-muted">Your answers stay on this device.</p>
    </section>
  );
}

/** Two answers, one tap; keys 1 and 2 as well. */
function Two({ ask, a, b, onPick }: { ask: string; a: string; b: string; onPick: (side: 0 | 1) => void }) {
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "1") onPick(0); if (e.key === "2") onPick(1); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, [onPick]);
  return (
    <div className="rise">
      <h1 className="min-h-[7.5rem] !normal-case text-[2.4rem] !leading-[0.98] lg:text-[3rem]">{ask}</h1>
      <div className="mt-6 grid gap-3">{[a, b].map((x, i) => <button key={x} type="button" onClick={() => onPick(i as 0 | 1)} className="min-h-[104px] rounded-card bg-surface p-5 text-left text-[1.3rem] font-semibold leading-snug hover:bg-surface-muted active:bg-accent active:text-accent-ink">{x}</button>)}</div>
    </div>
  );
}

function Asks({ log, done, leave }: { log: StyleLog; done: () => void; leave: () => void }) {
  const [back, setBack] = useState<number | null>(null);
  const first = nextAsk(log.a), i = back ?? (first < 0 ? ASKS.length - 1 : first), q = ASKS[i];
  const pick = useCallback((v: 0 | 1) => {
    const a = { ...log.a, [q.id]: v };
    saveStyle((l) => ({ ...l, a }));
    setBack(null);
    if (nextAsk(a) < 0) done();
  }, [log.a, q.id, done]);
  return (
    <div className="mx-auto max-w-[640px]">
      <header className="mb-6 flex items-center gap-4">
        <button type="button" aria-label="Back" onClick={() => (i === 0 ? leave() : setBack(i - 1))} className="-ml-2 grid size-12 shrink-0 place-items-center rounded-full"><ArrowLeft size={22} aria-hidden /></button>
        <span role="progressbar" aria-label="Questions" aria-valuemin={0} aria-valuemax={20} aria-valuenow={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><span className="block h-full bg-accent transition-[width]" style={{ width: `${(i / 20) * 100}%` }} /></span>
        <span className="stat text-[1.4rem] text-ink-muted">{i + 1}/20</span>
      </header>
      <Two key={q.id} ask={q.ask} a={q.a} b={q.b} onPick={pick} />
    </div>
  );
}

/** Where they stand between the two sides: six places, no numbers. */
const Bar = ({ l }: { l: Lean }) => (
  <div className="mt-2">
    <div aria-hidden className="relative h-2.5 rounded-full bg-line"><span className="absolute top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-surface bg-accent" style={{ left: `${6 + (l.n / 5) * 88}%` }} /></div>
    <div className="mt-2.5 flex justify-between text-[0.92rem] font-semibold"><span className={l.side === "a" ? "" : "text-ink-muted"}>{l.scale.a.name}</span><span className={l.side === "b" ? "" : "text-ink-muted"}>{l.scale.b.name}</span></div>
  </div>
);
const Line = ({ label, text, lit }: { label: string; text: string; lit?: boolean }) => <div className={lit ? "rounded-control bg-lens-tint p-4" : ""}><dt className={`text-[0.92rem] font-semibold ${lit ? "text-accent" : "text-ink-muted"}`}>{label}</dt><dd className="mt-0.5 leading-snug">{text}</dd></div>;

function Mine({ mine }: { mine: Lean[] }) {
  return (
    <>
      <section className="mb-6 rounded-[26px] bg-surface p-6 lg:p-9">
        <p className="font-semibold text-ink-muted">Your work style</p>
        <h1 className="mt-2 text-[3.1rem] !leading-[0.92] lg:text-[4.4rem]">{mine.map((l) => <span key={l.scale.id} className="block">{l.scale[l.side].name}</span>)}</h1>
      </section>
      <div className="mb-6 grid gap-3">
        {mine.map((l) => { const s = l.scale[l.side]; return (
          <section key={l.scale.id} aria-label={l.scale.name} className="rounded-card bg-surface p-5 lg:p-7">
            <p className="font-semibold text-ink-muted">{l.scale.name}</p>
            <Bar l={l} />
            <p className="mt-5 text-[1.25rem] font-semibold leading-snug">{l.close ? "You can do both, and you lean this way. " : ""}{s.you}</p>
            <dl className="mt-4 space-y-3.5"><Line label="What it gives people" text={s.gift} /><Line label="How it’s read here" text={s.here} /><Line label="Under pressure" text={s.pressure} /><Line lit label="Try this" text={s.do} /></dl>
          </section>
        ); })}
      </div>
    </>
  );
}

/** Four questions about them, held only while the page is open. */
function Them({ mine }: { mine: Lean[] }) {
  const [them, setThem] = useState<Record<string, "a" | "b">>({}), i = STYLE.read.findIndex((r) => !them[r.scale]), r = STYLE.read[i];
  const pick = useCallback((v: 0 | 1) => { if (i === 3) saveStyle((l) => stepDone(l, "them")); setThem((x) => ({ ...x, [STYLE.read[i].scale]: v ? "b" : "a" })); window.scrollTo(0, 0); }, [i, setThem]);
  if (r)
    return (
      <>
        <p className="tag mb-3 text-accent">{i === 0 ? "Think of one person: your boss, a client, a colleague" : `${i + 1} of 4`}</p>
        <Two key={r.scale} ask={r.ask} a={r.a} b={r.b} onPick={pick} />
        {i === 0 && <p className="mt-4 text-[0.92rem] text-ink-muted">Nothing about them is saved.</p>}
      </>
    );
  const all = compare(mine, them), off = all.filter((x) => !x.same).length;
  return (
    <>
      <h1 className="text-[2.9rem] !leading-[0.92] lg:text-[3.8rem]">{off === 0 ? "You two are alike" : off === 4 ? "Opposites. That can work." : `You differ on ${["", "one thing", "two things", "three things"][off]}`}</h1>
      <div className="mt-6 grid gap-3">
        {all.map((x) => (
          <section key={x.scale.id} aria-label={x.scale.name} className={`rounded-card p-5 ${x.same ? "bg-surface" : "bg-lens-tint"}`}>
            <p className="font-semibold text-ink-muted">{x.scale.name}</p>
            <p className="mt-1.5 font-display text-[1.7rem] font-bold uppercase leading-[1.02]">{x.same ? `Both of you: ${x.scale[x.side].name}` : <>Them: <span className="text-accent">{x.scale[x.them].name}</span><br />You: {x.scale[x.side].name}</>}</p>
            <p className="mt-3 text-[1.1rem] leading-snug">{x.scale[x.them].them}</p>
          </section>
        ))}
      </div>
      <p className="mt-5 text-ink-muted">It’s a guess from four answers. Watch them for a week and see if it holds.</p>
      <button type="button" onClick={() => setThem({})} className={buttonClass("secondary", `mt-5 ${wide}`)}>Somebody else</button>
      <NextStrip className="mt-3" room="style" />
    </>
  );
}

function MyPage({ mine }: { mine: Lean[] }) {
  useEffect(() => { saveStyle((l) => (l.done.includes("page") ? l : stepDone(l, "page"))); }, []);
  return (
    <>
      <section className="rounded-[26px] bg-ink p-6 text-bg lg:p-9">
        <h1 className="text-[2.9rem] !leading-[0.92] lg:text-[3.8rem]">How to work with me</h1>
        <ul className="mt-6 space-y-5">{mine.map((l) => <li key={l.scale.id} className="text-[1.15rem] font-semibold leading-snug">{l.scale[l.side].me}</li>)}</ul>
      </section>
      <CopyButton text={page(mine)} label="Copy it" className={buttonClass("primary", `mt-4 ${wide}`)} />
      <p className="mt-4 text-ink-muted">Send it to a new boss in your first week, or to your team. Change any line that isn’t you. Then ask for theirs.</p>
      <NextStrip className="mt-4" room="style" />
    </>
  );
}
