"use client";
/** What everybody around you already knows: guess the saying, answer the small talk, survive the game. */
import { useEffect, useState } from "react";
import { Check, Volume2, X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { choices, CULTURE, THEM, USE, YOU, type Saying, type Use } from "@/lib/culture";
import { speak, stopSpeaking } from "@/lib/speech/device";
import type { Voice } from "@/lib/speech/clips";
import { dayNumber } from "@/lib/today";

const TABS = [["sayings", "Sayings"], ["talk", "Small talk"], ["sports", "Sports"], ["pop", "Pop culture"]] as const;
type Tab = (typeof TABS)[number][0];
const chip = (on: boolean) => `min-h-11 rounded-control px-3.5 text-[0.92rem] font-semibold ${on ? "bg-accent text-accent-ink" : "bg-surface-muted hover:bg-line"}`;
const STAMP: Record<Use, string> = { say: "bg-accent text-accent-ink", know: "bg-ink text-bg", skip: "bg-[#E5484D] text-white" };
const Stamp = ({ use }: { use: Use }) => <span className={`shrink-0 rounded-[7px] px-2.5 py-1 font-display text-[1rem] font-bold uppercase leading-none ${STAMP[use]}`}>{USE[use]}</span>;
const Hear = ({ text, voice, dark }: { text: string; voice: Voice; dark?: boolean }) => (
  <button type="button" onClick={() => void speak(text, 1, voice)} aria-label={`Hear: ${text}`} className={`grid size-11 shrink-0 place-items-center rounded-full ${dark ? "bg-night text-ink" : "bg-surface-muted hover:bg-line"}`}><Volume2 size={19} aria-hidden /></button>
);

export function CultureView() {
  const [tab, setTab] = useState<Tab>("sayings");
  useEffect(() => {
    const t = TABS.find(([k]) => k === new URLSearchParams(location.search).get("tab"));
    if (t) queueMicrotask(() => setTab(t[0]));
    return stopSpeaking;
  }, []);
  return (
    <>
      <div className="mb-5 flex gap-1.5 lg:gap-2" role="group" aria-label="Sections">
        {TABS.map(([k, name]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => { stopSpeaking(); setTab(k); }} className={`grow lg:grow-0 ${chip(tab === k).replace("px-3.5", "px-1.5 lg:px-3.5")}`}>{name}</button>)}
      </div>
      {tab === "sayings" ? <Sayings /> : tab === "talk" ? <Talk /> : tab === "sports" ? <Sports /> : <Pop />}
    </>
  );
}

const Back = ({ name, className = "" }: { name: string; className?: string }) => (
  <>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={asset(`/art/culture-${name}.webp`)} alt="" className={`absolute inset-0 -z-10 h-full w-full object-cover ${className}`} />
    <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/70 via-55% to-night/10" />
  </>
);

/* ---------- sayings ---------- */
function Sayings() {
  const all = CULTURE.sayings;
  // Every day opens on another one; the steps are co-prime with the list, so all of them come round.
  const [turn, setTurn] = useState(() => dayNumber() * 7);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState({ right: 0, of: 0 });
  const [use, setUse] = useState<Use>("say");
  const s = all[(turn * 13) % all.length];
  const c = choices(s);
  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    setScore({ right: score.right + (i === c.ans ? 1 : 0), of: score.of + 1 });
    if (s.line) void speak(s.line, 1, YOU);
  };
  return (
    <>
      <section aria-label="What did they mean?" className="overflow-hidden rounded-[26px] bg-surface lg:grid lg:grid-cols-2">
        <div className="relative isolate flex min-h-[230px] flex-col justify-end p-5 lg:min-h-[480px] lg:p-7">
          <Back name="sayings" className="object-[62%_20%]" />
          {score.of > 0 && <p className="absolute right-4 top-4 rounded-full bg-night/80 px-3.5 py-1.5 font-bold"><span className="text-accent">{score.right}</span> of {score.of}</p>}
          <p className="mb-2 font-semibold">Somebody says</p>
          <h2 key={s.id} className="rise !normal-case text-[2.7rem] !leading-[0.95] lg:text-[3.6rem]">“{s.say}”</h2>
        </div>
        <div aria-live="polite" className="flex flex-col lg:justify-center">
          {picked === null ? (
            <div className="lg:p-4">
              <p className="px-5 pb-3 pt-4 text-ink-muted">What do they mean?</p>
              {c.options.map((o, i) => (
                <button key={o} type="button" onClick={() => pick(i)} className="flex min-h-[72px] w-full items-center gap-4 border-t border-line px-5 py-3 text-left text-[1.1rem] font-semibold leading-snug hover:bg-surface-muted"><span aria-hidden className="stat w-6 shrink-0 text-[1.6rem] text-accent">{i + 1}</span>{o}</button>
              ))}
            </div>
          ) : (
            <div className="rise p-5 lg:p-7">
              <p className={`font-display text-[1.7rem] font-bold uppercase leading-none ${picked === c.ans ? "text-accent" : ""}`}>{picked === c.ans ? "You got it" : "Not that one"}</p>
              <p className="mt-3 text-[1.3rem] font-semibold leading-snug">{s.means}.</p>
              <div className="mt-5"><Verdict s={s} /></div>
              <button type="button" onClick={() => { stopSpeaking(); setPicked(null); setTurn(turn + 1); }} className={buttonClass("primary", "mt-6 w-full")}>Next one</button>
            </div>
          )}
        </div>
      </section>

      <h2 className="mb-3 mt-10 text-[1.9rem]">All {all.length}</h2>
      <div className="mb-4 flex gap-2" role="group" aria-label="Which ones">
        {(["say", "know", "skip"] as const).map((u) => <button key={u} type="button" aria-pressed={use === u} onClick={() => setUse(u)} className={chip(use === u)}>{USE[u]} · {all.filter((x) => x.use === u).length}</button>)}
      </div>
      <p className="mb-4 max-w-[60ch] text-ink-muted">{{ say: "Safe anywhere. One in a meeting is plenty. The rest of the time, plain words sound smarter.", know: "You’ll hear these every week. You need to understand them. You don’t need to use them.", skip: "People still say these. You don’t have to. Here’s what works better." }[use]}</p>
      <ul className="grid items-start gap-2 lg:grid-cols-2">
        {all.filter((x) => x.use === use).map((x) => (
          <li key={x.id}>
            <details className="group rounded-card bg-surface p-4">
              <summary className="flex cursor-pointer list-none items-center gap-4 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0 flex-1"><b className="block text-[1.08rem]">{x.say}</b><span className="mt-0.5 block leading-snug text-ink-muted">{x.means}</span></span>
                <span aria-hidden className="font-display text-[1.5rem] text-accent transition-transform group-open:rotate-45">+</span>
              </summary>
              <div className="mt-4"><Verdict s={x} /></div>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}

function Verdict({ s }: { s: Saying }) {
  const line = s.line || s.swap!;
  return (
    <>
      <div className="flex items-start gap-3"><Stamp use={s.use} />{s.why && <p className="leading-snug">{s.why}</p>}</div>
      <div className="mt-3 flex items-center gap-3 rounded-control bg-bg p-3">
        <Hear text={line} voice={YOU} />
        <p className="leading-snug">{s.swap && <b>Say this: </b>}“{line}”</p>
      </div>
    </>
  );
}

/* ---------- small talk ---------- */
function Talk() {
  const [i, setI] = useState(0);
  const [step, setStep] = useState(0);
  const x = CULTURE.talk[i];
  const go = (n: number) => { stopSpeaking(); setI(n); setStep(0); };
  const answer = () => { setStep(1); void speak(x.you, 1, YOU); };
  return (
    <>
      <section aria-label="Small talk" className="overflow-hidden rounded-[26px] bg-surface lg:grid lg:grid-cols-2">
        <div className="relative isolate flex min-h-[200px] flex-col justify-end p-5 lg:min-h-[520px] lg:p-7">
          <Back name="talk" className="object-[50%_25%]" />
          <h2 className="text-[2rem] !leading-[0.95] lg:text-[3rem]">{x.where}</h2>
        </div>
        <div className="flex min-h-[380px] flex-col p-5 lg:p-7">
          <div aria-live="polite" className="flex flex-1 flex-col gap-3">
            <div className="flex items-end gap-2 pr-6"><p className="rounded-[22px] rounded-bl-[6px] bg-surface-muted px-4 py-3 text-[1.15rem] font-semibold leading-snug">{x.they}</p><Hear text={x.they} voice={THEM} /></div>
            {step === 0 ? <p className="my-auto text-center text-ink-muted">Say your answer out loud first.</p> : (
              <div className="rise flex flex-col gap-3">
                <div className="flex items-end justify-end gap-2 pl-6"><Hear text={x.you} voice={YOU} /><p className="rounded-[22px] rounded-br-[6px] bg-accent px-4 py-3 text-[1.15rem] font-semibold leading-snug text-accent-ink">{x.you} <span className="mt-1 block">{x.ask}</span></p></div>
                <p className="mt-3 flex gap-2.5 leading-snug"><X size={19} aria-hidden className="mt-0.5 shrink-0 text-[#FF7A7E]" /><span><s className="text-ink-muted">{x.flop}</s><br />{x.why}</span></p>
              </div>
            )}
          </div>
          <div className="mt-5">
            {step === 0 ? <button type="button" onClick={answer} className={buttonClass("primary", "w-full")}>Show me a good one</button> : <button type="button" onClick={() => go((i + 1) % CULTURE.talk.length)} className={buttonClass("primary", "w-full")}>Next moment</button>}
            <p className="mt-3 text-center text-[0.92rem] text-ink-muted">{i + 1} of {CULTURE.talk.length}</p>
          </div>
        </div>
      </section>
      <p className="my-8 max-w-[24ch] font-display text-[2.3rem] font-bold uppercase leading-[0.95] lg:text-[3rem]">Answer. Add one small detail. <span className="text-accent">Ask back.</span></p>
      <div className="grid gap-3 lg:grid-cols-2">
        {([["Always safe", CULTURE.safe, true], ["Leave it alone", CULTURE.leave, false]] as const).map(([t, items, ok]) => (
          <div key={t} className="rounded-card bg-surface p-5">
            <h2 className="mb-3 text-[1.5rem]">{t}</h2>
            <ul className="space-y-2">{items.map((y) => <li key={y} className="flex gap-2.5 leading-snug">{ok ? <Check size={18} aria-hidden className="mt-0.5 shrink-0 text-accent" /> : <X size={18} aria-hidden className="mt-0.5 shrink-0 text-ink-muted" />}{y}</li>)}</ul>
          </div>
        ))}
      </div>
    </>
  );
}

/* ---------- sports ---------- */
function Sports() {
  const [id, setId] = useState(CULTURE.sports[0].id);
  const x = CULTURE.sports.find((p) => p.id === id)!;
  return (
    <>
      <div className="no-bar -mx-5 mb-3 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0" role="group" aria-label="Which sport">
        {CULTURE.sports.map((p) => <button key={p.id} type="button" aria-pressed={p.id === id} onClick={() => { stopSpeaking(); setId(p.id); }} className={`shrink-0 ${chip(p.id === id)}`}>{p.name}</button>)}
      </div>
      <article aria-live="polite" className="overflow-hidden rounded-[26px] bg-surface">
        <div key={id} className="rise relative isolate flex min-h-[290px] flex-col justify-end p-5 lg:min-h-[400px] lg:p-7">
          <Back name={x.id} className="object-[50%_25%]" />
          <p className="font-semibold text-accent">{x.when}</p>
          <h2 className="text-[3.6rem] !leading-[0.88] lg:text-[5rem]">{x.name}</h2>
        </div>
        <div className="grid gap-7 p-5 lg:grid-cols-2 lg:p-7">
          <div>
            <h3 className="mb-3 font-display text-[1.5rem] font-bold uppercase">Enough to follow it</h3>
            <ol className="space-y-3">{x.how.map((h, i) => <li key={h} className="flex gap-3 leading-snug"><span aria-hidden className="stat w-5 shrink-0 text-[1.4rem] text-accent">{i + 1}</span>{h}</li>)}</ol>
          </div>
          <div>
            <h3 className="mb-3 font-display text-[1.5rem] font-bold uppercase">The big day</h3>
            <p className="leading-snug">{x.big}</p>
            <p className="mt-4 leading-snug"><b className="text-accent">Good to know. </b>{x.know}</p>
          </div>
          <div className="grid gap-3 lg:col-span-2 lg:grid-cols-2">
            {([["Say", x.say], ["Or just ask", x.ask]] as const).map(([t, l]) => <div key={t} className="flex items-center gap-3 rounded-card bg-accent p-4 text-accent-ink"><p className="flex-1 text-[1.2rem] font-bold leading-snug"><span className="block text-[0.9rem] font-semibold">{t}</span>“{l}”</p><Hear text={l} voice={YOU} dark /></div>)}
          </div>
          {x.work.length > 0 && <p className="leading-snug text-ink-muted lg:col-span-2">At work you’ll hear: {x.work.map((w, i) => <span key={w}>{i > 0 && ", "}<b className="text-ink">{w}</b> ({CULTURE.sayings.find((s) => s.say === w)!.means.replace(/^[A-Z](?=[a-z ’])/, (c) => c.toLowerCase())})</span>)}.</p>}
        </div>
      </article>
    </>
  );
}

/* ---------- pop culture ---------- */
function Pop() {
  return (
    <>
      <section className="relative isolate mb-8 flex min-h-[250px] flex-col justify-end overflow-hidden rounded-[26px] p-5 lg:min-h-[340px] lg:p-7">
        <Back name="pop" className="object-[50%_35%]" />
        <h2 className="max-w-[16ch] text-[2.4rem] !leading-[0.92] lg:text-[3.6rem]">Everybody laughed. Here’s why.</h2>
      </section>
      {CULTURE.pop.map((g) => (
        <section key={g.name} aria-label={g.name} className="mb-9">
          <h2 className="mb-3 text-[1.9rem]">{g.name}</h2>
          <ul className="grid gap-3 lg:grid-cols-2">
            {g.items.map((x) => (
              <li key={x.ref} className="rounded-card bg-surface p-5">
                <h3 className="!normal-case font-display text-[1.75rem] font-bold leading-[1]">{x.ref}</h3>
                <p className="mt-1.5 text-[0.92rem] font-semibold text-accent">{x.src}</p>
                <p className="mt-2.5 leading-snug">{x.means}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="rounded-card bg-surface p-5 text-[1.1rem] leading-snug"><b className="text-accent">Didn’t get it? </b>“I grew up on different movies. What’s that from?” People love explaining, and now you have something to talk about.</p>
    </>
  );
}
