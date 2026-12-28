"use client";
/** What everybody around you already knows: guess the saying, answer the small talk, survive the game. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Search, Volume2, X } from "lucide-react";
import { Better, FastTalk } from "./SpeakPanels";
import { SPEAK as SPEAK_NAV } from "@/components/course/nav";
import { subChip, subRow } from "@/components/shell/SubNav";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { choices, CULTURE, mix, THEM, USE, YOU, type Saying, type Use } from "@/lib/culture";
import { SPEAK } from "@/lib/speak";
import { speak, stopSpeaking } from "@/lib/speech/device";
import type { Voice } from "@/lib/speech/clips";
import { dayNumber } from "@/lib/today";

/** Three doors in Speak. Inside two of them, what there is to choose from. */
const BETTER = [["better", "How it’s said here"], ["fast", "Fast talk"]] as const;
const CULTURE_TABS = [["sayings", "Sayings"], ["talk", "Small talk"], ["sports", "Sports"], ["pop", "Pop culture"], ["avoid", "Don’t ask"]] as const;
const TABS = [...BETTER, ...CULTURE_TABS];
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
  const [find, setFind] = useState("");
  const go = (k: Tab) => { stopSpeaking(); setFind(""); setTab(k); };
  return (
    <>
      <nav aria-label="Speak" className={subRow}>
        {SPEAK_NAV.slice(0, 2).map(([href, name]) => <Link key={href} href={href} className={subChip(false)}>{name}</Link>)}
        {([["better", "Say it better", BETTER], ["sayings", "Culture", CULTURE_TABS]] as const).map(([k, name, list]) => {
          const on = list.some(([x]) => x === tab);
          return <button key={k} type="button" aria-pressed={on} onClick={() => go(k)} className={subChip(on)}>{name}</button>;
        })}
      </nav>
      <div role="group" aria-label="Which part" className="no-bar -mx-5 mb-4 flex gap-5 overflow-x-auto border-b border-line px-5 lg:mx-0 lg:px-0">
        {(BETTER.some(([x]) => x === tab) ? BETTER : CULTURE_TABS).map(([k, name]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => go(k)} className={`-mb-px min-h-11 shrink-0 border-b-[3px] font-semibold ${tab === k ? "border-accent" : "border-transparent text-ink-muted hover:text-ink"}`}>{name}</button>)}
      </div>
      <label className="mb-3 flex min-h-14 items-center gap-3 rounded-card bg-surface px-4 focus-within:outline-2 focus-within:outline-accent">
        <Search size={20} aria-hidden className="shrink-0 text-accent" />
        <input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Heard something? Look it up" aria-label="Look something up" className="min-w-0 flex-1 bg-transparent text-[1.05rem] !outline-none placeholder:text-ink-muted" />
      </label>
      {find.trim().length > 1 ? <Found q={find} /> : <>
      {tab === "better" ? <Better /> : tab === "fast" ? <FastTalk /> : tab === "sayings" ? <Sayings /> : tab === "talk" ? <Talk /> : tab === "sports" ? <Sports /> : tab === "pop" ? <Pop /> : <Avoid />}
      </>}
    </>
  );
}

const INDEX: { t: string; m: string; at: string }[] = [
  ...SPEAK.swaps.map((x) => ({ t: x.home, m: `Here you’d say: “${x.here}” ${x.why}`, at: "Say it better" })),
  ...SPEAK.fast.map((x) => ({ t: x.say, m: x.means, at: "Fast talk" })),
  ...SPEAK.numbers.map((x) => ({ t: x.write, m: `${x.say}. ${x.why}`, at: "Numbers and dates" })),
  ...CULTURE.sayings.map((s) => ({ t: s.say, m: s.means, at: USE[s.use] })),
  ...CULTURE.pop.flatMap((g) => g.items.map((x) => ({ t: x.ref, m: `${x.short}. ${x.means}`, at: g.name }))),
  ...CULTURE.sports.flatMap((p) => [{ t: p.name, m: p.big, at: "Sports" }, ...[...p.words, ...p.names].map(([t, m]) => ({ t, m, at: p.name }))]),
  ...CULTURE.avoid.flatMap((g) => g.items.map((x) => ({ t: x.say, m: `${x.here} Better: ${x.instead}`, at: "Don’t ask" }))),
  ...CULTURE.finish.map((f) => ({ t: f.q.replace("…", f.right), m: f.why, at: "An old saying" })),
];
const flat = (x: string) => x.toLowerCase().replace(/[^a-z0-9 ]/g, "");
/** Words typed on a train, half remembered: every one of them has to be there, in any order. The title counts first. */
function Found({ q }: { q: string }) {
  const words = flat(q).split(" ").filter(Boolean);
  const inside = (x: string) => words.every((w) => ` ${flat(x)}`.includes(` ${w}`));
  const hits = [...INDEX.filter((x) => inside(x.t)), ...INDEX.filter((x) => !inside(x.t) && inside(`${x.t} ${x.m}`))].slice(0, 20);
  return (
    <div aria-live="polite">
      {hits.length === 0 && <p className="rounded-card bg-surface p-5 leading-snug">Not in here yet. Ask whoever said it: “What’s that from?” People love explaining.</p>}
      <ul className="grid items-start gap-2 lg:grid-cols-2">
        {hits.map((x) => <li key={x.t + x.at} className="rounded-card bg-surface p-5"><p className="text-[0.92rem] font-semibold text-accent">{x.at}</p><p className="mt-1 font-display text-[1.6rem] font-bold leading-none">{x.t}</p><p className="mt-2 leading-snug">{x.m}</p></li>)}
      </ul>
    </div>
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
const PLACES = [...new Set(CULTURE.talk.map((x) => x.group))];
function Talk() {
  const [place, setPlace] = useState(PLACES[0]);
  const all = CULTURE.talk.filter((x) => x.group === place);
  const [i, setI] = useState(0);
  const [step, setStep] = useState(0);
  const x = all[i];
  const go = (n: number) => { stopSpeaking(); setI(n); setStep(0); };
  const answer = () => { setStep(1); void speak(x.you, 1, YOU); };
  return (
    <>
      <div className="no-bar -mx-5 mb-3 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0" role="group" aria-label="Where">
        {PLACES.map((p) => <button key={p} type="button" aria-pressed={p === place} onClick={() => { setPlace(p); go(0); }} className={`shrink-0 ${chip(p === place)}`}>{p}</button>)}
      </div>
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
            {step === 0 ? <button type="button" onClick={answer} className={buttonClass("primary", "w-full")}>Show me a good one</button> : <button type="button" onClick={() => go((i + 1) % all.length)} className={buttonClass("primary", "w-full")}>Next moment</button>}
            <p className="mt-3 text-center text-[0.92rem] text-ink-muted">{i + 1} of {all.length}</p>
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
          {([["Words you’ll hear", x.words], ["Names to know", x.names]] as const).map(([t, rows]) => (
            <div key={t}>
              <h3 className="mb-1 font-display text-[1.5rem] font-bold uppercase">{t}</h3>
              <dl>{rows.map(([w, m]) => <div key={w} className="border-t border-line py-2.5 leading-snug first:border-0"><dt className="font-bold">{w}</dt><dd className="text-ink-muted">{m}</dd></div>)}</dl>
            </div>
          ))}
          {x.work.length > 0 && <p className="leading-snug text-ink-muted lg:col-span-2">At work you’ll hear: {x.work.map((w, i) => <span key={w}>{i > 0 && ", "}<b className="text-ink">{w}</b> ({CULTURE.sayings.find((s) => s.say === w)!.means.replace(/^[A-Z](?=[a-z ’])/, (c) => c.toLowerCase())})</span>)}.</p>}
        </div>
      </article>
      <Quiz key={id} sport={id} name={x.name} />
    </>
  );
}

/** Could you sit through one? */
function Quiz({ sport, name }: { sport: string; name: string }) {
  const all = CULTURE.quiz.filter((q) => q.sport === sport);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const q = all[i], { options, ans } = mix(q.q, q.right, q.wrong);
  return (
    <section aria-label={`${name} questions`} className="mt-3 overflow-hidden rounded-[26px] bg-surface">
      <div className="p-5 lg:p-7"><p className="text-ink-muted">{all.length > 1 ? `Question ${i + 1} of ${all.length}` : "One question"}</p><h2 className="mt-2 !normal-case text-[2rem] !leading-none">{q.q}</h2></div>
      <div aria-live="polite">
        {options.map((o, k) => <button key={o} type="button" disabled={picked !== null} onClick={() => setPicked(k)} className={`flex min-h-[64px] w-full items-center gap-4 border-t border-line px-5 py-3 text-left font-semibold leading-snug lg:px-7 ${picked === null ? "hover:bg-surface-muted" : k === ans ? "bg-accent text-accent-ink" : k === picked ? "bg-surface-muted" : "text-ink-muted"}`}><span aria-hidden className="stat w-6 shrink-0 text-[1.5rem]">{k + 1}</span>{o}</button>)}
        {picked !== null && <div className="rise p-5 lg:px-7"><p className="leading-snug"><b className="text-accent">{picked === ans ? "You got it. " : "Not that one. "}</b>{q.why}</p>{all.length > 1 && <button type="button" onClick={() => { setI((i + 1) % all.length); setPicked(null); }} className={buttonClass("primary", "mt-4 w-full lg:w-auto")}>Next question</button>}</div>}
      </div>
    </section>
  );
}

/* ---------- pop culture ---------- */
function Pop() {
  const [name, setName] = useState(CULTURE.pop[0].name);
  const g = CULTURE.pop.find((x) => x.name === name)!;
  return (
    <>
      <div className="no-bar -mx-5 mb-3 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0" role="group" aria-label="What about">
        {CULTURE.pop.map((x) => <button key={x.name} type="button" aria-pressed={x.name === name} onClick={() => setName(x.name)} className={`shrink-0 ${chip(x.name === name)}`}>{x.name}</button>)}
      </div>
      <section key={name} aria-label={g.name}>
        <div className="rise relative isolate mb-3 flex min-h-[260px] flex-col justify-end overflow-hidden rounded-[26px] p-5 lg:min-h-[360px] lg:p-7">
          <Back name={g.photo} className="object-[50%_30%]" />
          <h2 className="text-[3.4rem] !leading-[0.88] lg:text-[5rem]">{g.name}</h2>
          <p className="mt-2">Guess first. Then tap to see.</p>
        </div>
        <ul className="grid items-start gap-2 lg:grid-cols-2">
          {g.items.map((x) => (
            <li key={x.id}>
              <details className="group rounded-card bg-surface p-5">
                <summary className="flex cursor-pointer list-none items-center gap-4 [&::-webkit-details-marker]:hidden">
                  <h3 className="min-w-0 flex-1 !normal-case font-display text-[1.65rem] font-bold leading-[1]">{x.ref}</h3>
                  <span aria-hidden className="font-display text-[1.7rem] text-accent transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-[1.1rem] font-semibold leading-snug">{x.short}.</p>
                <p className="mt-1.5 leading-snug">{x.means}</p>
                <p className="mt-2 text-[0.92rem] font-semibold text-accent">{x.src}</p>
              </details>
            </li>
          ))}
        </ul>
      </section>
      <p className="mt-8 rounded-card bg-surface p-5 text-[1.1rem] leading-snug"><b className="text-accent">Didn’t get it? </b>“I grew up on different movies. What’s that from?” People love explaining, and now you have something to talk about.</p>
    </>
  );
}

/* ---------- friendly at home, awkward here ---------- */
function Avoid() {
  const [name, setName] = useState(CULTURE.avoid[0].name);
  const g = CULTURE.avoid.find((x) => x.name === name)!;
  return (
    <>
      <section className="relative isolate mb-3 flex min-h-[300px] flex-col justify-end overflow-hidden rounded-[26px] p-5 lg:min-h-[400px] lg:p-7">
        <Back name="avoid" className="object-[50%_25%]" />
        <h2 className="max-w-[14ch] text-[2.7rem] !leading-[0.9] lg:text-[4.4rem]">Kind at home. Awkward here.</h2>
        <p className="mt-3 max-w-[52ch] leading-snug">You ask because you care. Here the same question can close the door. This is how it’s read, and what to ask instead.</p>
      </section>
      <div className="no-bar -mx-5 mb-3 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0" role="group" aria-label="What about">
        {CULTURE.avoid.map((x) => <button key={x.name} type="button" aria-pressed={x.name === name} onClick={() => setName(x.name)} className={`shrink-0 ${chip(x.name === name)}`}>{x.name}</button>)}
      </div>
      <ul key={name} className="rise grid gap-3 lg:grid-cols-2" aria-label={name}>
        {g.items.map((x) => (
          <li key={x.id} className="flex flex-col overflow-hidden rounded-card bg-surface">
            <div className="flex-1 p-5">
              <h3 className="flex items-start gap-3 !normal-case font-display text-[1.75rem] font-bold leading-[1]"><X size={24} strokeWidth={3} aria-hidden className="mt-0.5 shrink-0 text-[#FF7A7E]" />“{x.say}”</h3>
              <p className="mt-3 leading-snug text-ink-muted"><b>At home: </b>{x.home}</p>
              <p className="mt-2 leading-snug"><b>Here: </b>{x.here}</p>
            </div>
            <div className="flex items-center gap-3 bg-accent px-5 py-3.5 text-accent-ink"><Check size={22} strokeWidth={3} aria-hidden className="shrink-0" /><p className="flex-1 text-[1.1rem] font-bold leading-snug">{x.instead}</p><Hear text={x.instead} voice={YOU} dark /></div>
          </li>
        ))}
      </ul>
      <h2 className="mb-3 mt-10 text-[1.9rem]">If somebody asks you</h2>
      <p className="mb-4 max-w-[60ch] text-ink-muted">You don’t owe an answer. Stay warm, stay short, and hand the question back.</p>
      <ul className="grid gap-2 lg:grid-cols-2">
        {CULTURE.dodge.map(([q, a]) => <li key={q} className="flex items-center gap-3 rounded-card bg-surface p-4"><p className="flex-1 leading-snug"><span className="block text-ink-muted">{q}</span><b className="mt-1 block text-[1.08rem]">“{a}”</b></p><Hear text={a} voice={YOU} /></li>)}
      </ul>
    </>
  );
}
