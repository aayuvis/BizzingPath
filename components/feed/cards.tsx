"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUp, Bookmark, Check, Play, Volume2, VolumeX } from "lucide-react";
import { MouthSide } from "@/components/accent/Mouth";
import { useMouth } from "@/components/accent/MouthPlayer";
import { SayIt } from "@/components/accent/SayIt";
import { Inline } from "@/components/content/Inline";
import { BANK, COACH } from "@/lib/accent/data";
import { watchIn } from "@/lib/accent/mouth";
import { said } from "@/lib/accent/plan";
import { asset } from "@/lib/base";
import { LENS_LABEL } from "@/lib/content/labels";
import type { Card, Mark } from "@/lib/feed";
import { markToon, saveAccent, togglePhrase, useKey, type SavedPhrase } from "@/lib/lesson/state";
import { plain, speak, stopSpeaking } from "@/lib/speech/device";
import { useLens } from "@/lib/store";
import { dayNumber } from "@/lib/today";
import { REGIONS } from "@/lib/usa";
import map from "@/lib/usa-map.json";
import { PairPlay } from "./PairCard";

interface P<K extends Card["kind"]> { card: Card & { kind: K }; live: boolean; kept: Mark | undefined; onMark: (m: Mark) => void; onNext: () => void }

export function CardView({ card, ...p }: { card: Card } & Omit<P<Card["kind"]>, "card">) {
  switch (card.kind) {
    case "pair": return <Pair card={card} {...p} />;
    case "quiz": case "ask": case "saying": return <Choice card={card} {...p} />;
    case "flip": return <Flip card={card} {...p} />;
    case "push": return <Push card={card} {...p} />;
    case "word": return <Word card={card} {...p} />;
    case "ear": return <Ear card={card} {...p} />;
    case "echo": return <Echo card={card} {...p} />;
    case "talk": return <Talk card={card} {...p} />;
    case "region": return <Where card={card} {...p} />;
    case "clip": return <Clip card={card} {...p} />;
    case "film": return <FilmCard card={card} {...p} />;
    case "city": return <City card={card} {...p} />;
    case "fact": return <Fact card={card} {...p} />;
    case "story": return <Story card={card} {...p} />;
    case "note": return <Note card={card} {...p} />;
    case "line": return <Line card={card} {...p} />;
  }
}

const top = "pt-[82px]";
/** The room the line is said in: its lesson's own scene. */
const art = (p?: string) => p && (p.startsWith("scene-") ? p : `culture-${p}`);
const AT: Record<string, string> = { "culture-sayings": "object-[88%_50%]", "culture-talk": "object-[22%_50%]", "culture-pop": "object-[22%_50%]" };
function Room({ packId, photo }: { packId?: string; photo?: string }) {
  if (!packId && !photo) return null;
  return (
    <div aria-hidden className="absolute inset-0 -z-10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/art/${photo ?? `scene-${packId!.split("-").at(-1)}`}.webp`)} alt="" className={`drift h-full w-full object-cover ${AT[photo ?? ""] ?? ""}`} onError={(e) => (e.currentTarget.hidden = true)} />
      <span className={`absolute inset-0 bg-gradient-to-t from-night ${photo ? "via-night/80 via-45% to-transparent to-80%" : "via-night/75 via-60% to-night/45"}`} />
    </div>
  );
}
/** The way on. Always in the same place, and a swipe does the same. */
function Next({ onNext, dark, label = "Next" }: { onNext: () => void; dark?: boolean; label?: string }) {
  return <button type="button" data-next onClick={onNext} className={`flex min-h-16 w-full items-center justify-center gap-2 rounded-card font-display text-[1.35rem] font-bold uppercase ${dark ? "bg-night text-ink" : "bg-surface-muted text-ink"}`}>{label}<ArrowUp size={20} aria-hidden /></button>;
}
/** The answer: colour floods from the thumb. Lime when it was read right, white when it wasn't. */
function Flood({ right, big, children, onNext }: { right: boolean; big: string; children: ReactNode; onNext: () => void }) {
  return (
    <div role="status" className={`flood absolute inset-0 z-20 flex flex-col px-6 pb-6 text-night ${top} ${right ? "bg-accent" : "bg-ink"}`}>
      <div className="no-bar min-h-0 flex-1 overflow-y-auto">
        <p className="font-display text-[4.6rem] font-bold uppercase !leading-[0.84]">{big}</p>
        <div className="mt-7 space-y-4">{children}</div>
      </div>
      <div className="pt-4"><Next onNext={onNext} dark /></div>
    </div>
  );
}
const Said = ({ label, children, soft, text = "" }: { label: string; children: ReactNode; soft?: boolean; text?: string }) => (
  <div className={`border-t-2 border-night pt-3 ${soft ? "opacity-65" : ""}`}><p className="tag !text-night">{label}</p><p className={`mt-1 font-display font-bold leading-[1.05] ${soft ? "text-[1.6rem]" : text.length > 110 ? "text-[2rem]" : text.length > 55 ? "text-[2.5rem]" : "text-[3.1rem]"}`}>{children}</p></div>
);
const Ask = ({ children }: { children: ReactNode }) => <p className="tag mb-3 px-6 text-accent">{children}</p>;

function Pair({ card, kept, onMark, onNext }: P<"pair">) {
  return (
    <div className={`flex h-full flex-col ${top}`}>
      <Room packId={card.packId} />
      <p className="tag px-6">{card.topic}</p>
      <h2 className="px-6 text-[1.5rem] text-accent">Does this work well?</h2>
      <PairPlay text={card.text} onPick={(v) => onMark(v === card.lands ? 1 : 0)} />
      {kept !== undefined && (
        <Flood right={kept === 1} big={kept === 1 ? "You got it." : card.lands ? "It does work." : "Not so well."} onNext={onNext}>
          {!card.lands && <Said label="Works less well" soft><Inline text={card.text} /></Said>}
          <Said label="Works better" text={card.better}><Inline text={card.better} /></Said>
          {card.note && <p className="text-[1.05rem] font-medium"><Inline text={card.note} /></p>}
        </Flood>
      )}
    </div>
  );
}

/** Answers are bands across the whole screen: the thumb can't miss. */
function Choice({ card, kept, onMark, onNext }: P<"quiz" | "ask" | "saying">) {
  const best = card.options[card.ans];
  const long = card.options.some((o) => o.text.length > 60);
  return (
    <div className={`flex h-full flex-col ${top}`}>
      <Room packId={card.packId} photo={art(card.photo)} />
      <div className={`flex min-h-0 flex-1 flex-col px-6 pb-5 ${card.photo ? "justify-end" : "justify-center"}`}>
        <p className="tag mb-3 text-accent">{card.kind === "ask" && !card.photo ? "Your turn" : card.tag}</p>
        <h2 className={`!normal-case !leading-[1] ${card.q.length > 90 ? "text-[2rem]" : "text-[2.5rem]"}`}>{card.q}</h2>
        {(card.kind === "saying" || card.hint) && <p className="mt-3 text-[1.1rem] text-ink-muted">{card.hint ?? "What do they mean?"}</p>}
      </div>
      <div className="flex shrink-0 flex-col pb-3">
        {card.options.map((o, i) => (
          <button key={o.text} type="button" data-key={String(i + 1)} onClick={() => onMark(i === card.ans ? 1 : 0)} className={`flex items-center gap-4 border-t border-line bg-surface px-6 text-left font-semibold leading-snug hover:bg-surface-muted ${long || card.options.length > 3 ? "min-h-[78px] py-2.5 text-[1.05rem]" : "min-h-[96px] py-3 text-[1.2rem]"}`}>
            <span aria-hidden className="stat w-6 shrink-0 text-[1.7rem] text-accent">{i + 1}</span>{o.text}
          </button>
        ))}
      </div>
      {kept !== undefined && (
        <Flood right={kept === 1} big={kept === 1 ? "That’s it." : "Not quite."} onNext={onNext}>
          <Said label={card.kind === "saying" || card.hint ? card.q : card.photo && card.photo !== "talk" && card.kind !== "quiz" ? "The answer" : "Works best"} text={card.full ?? best.text}>{card.full ?? best.text}</Said>
          {(best.note ?? card.why) && <p className="text-[1.1rem] font-medium">{best.note ?? card.why}</p>}
          {card.packId && <Link href={`/lesson/${card.packId}`} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Lesson: {card.topic}</Link>}
        </Flood>
      )}
    </div>
  );
}

/** Two sounds, two halves of the screen. */
function Ear({ card, live, kept, onMark, onNext }: P<"ear">) {
  const word = card.pair[card.said];
  const hear = useCallback(() => void speak(word, 1, COACH), [word]);
  useEffect(() => {
    if (!live || kept !== undefined) return;
    const t = setTimeout(hear, 600);
    return () => clearTimeout(t);
  }, [live, kept, hear]);
  return (
    <div className="relative grid h-full grid-rows-2">
      <h2 className="sr-only">Which word did you hear?</h2>
      {card.pair.map((w, i) => (
        <button key={w} type="button" data-key={String(i + 1)} onClick={() => onMark(i === card.said ? 1 : 0)} className={`grid place-items-center font-display text-[5.2rem] font-bold lowercase leading-none ${i ? "bg-ink pt-8 text-night" : "bg-surface-muted pb-2 pt-12"}`}>{w}</button>
      ))}
      <button type="button" data-key=" " onClick={hear} aria-label="Hear it again" className="absolute left-1/2 top-1/2 grid size-28 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-accent-ink"><span aria-hidden className="ring absolute inset-0 rounded-full border-4 border-accent" /><Volume2 size={44} aria-hidden /></button>
      <p aria-hidden className="tag absolute inset-x-0 top-[76px] text-center text-accent">Which one did you hear?</p>
      {kept !== undefined && (
        <Flood right={kept === 1} big={kept === 1 ? "Sharp ear." : `It was ${word}.`} onNext={onNext}>
          <p className="text-[1.1rem] font-medium">Tap each one. Say it back.</p>
          <div className="grid gap-3">
            {card.pair.map((w) => <button key={w} type="button" onClick={() => void speak(w, 0.8, COACH)} className="flex min-h-20 items-center justify-between rounded-card border-2 border-night px-5 font-display text-[2.6rem] font-bold leading-none">{w}<Volume2 size={28} aria-hidden /></button>)}
          </div>
        </Flood>
      )}
    </div>
  );
}

/** The strong beat takes over the screen. */
function Word({ card, kept, onMark, onNext }: P<"word">) {
  const { word: w } = card;
  const lens = useLens() ?? "IN";
  const h = w.heard[lens];
  const [tried, setTried] = useState(false);
  const mouth = useMouth(w.word, watchIn(w.phones, w.stress, h.as ? BANK.watch[h.sound] : [], !!h.as && h.sound === "end"));
  const pick = (ok: boolean) => {
    if (ok) saveAccent((l) => said(l, w.word, dayNumber()));
    onMark(ok ? 1 : 0);
    onNext();
  };
  return (
    <div className={`flex h-full flex-col ${top} pb-6`}>
      <Ask>Say this word</Ask>
      <h2 className="px-6 !leading-[0.88]" style={{ fontSize: `min(5.4rem, ${Math.floor(168 / w.word.length)}vw, ${Math.round(470 / w.word.length) / 10}rem)` }}>{w.word}</h2>
      <p className="mt-3 flex flex-wrap items-baseline gap-x-2 px-6 font-display text-[2.1rem] font-bold leading-none">
        <span className="font-sans text-[1rem] font-normal text-ink-muted">Say</span>
        {w.say.map((b, i) => <span key={i} className={i === w.stress ? "uppercase text-accent" : "lowercase text-ink-muted"}>{b}</span>)}
      </p>
      <p className="mt-3 px-6 text-[1.08rem] font-medium">“{w.sentence}”</p>
      {h.as && !tried && <p className="mt-1.5 px-6 text-ink-muted">Often heard from {LENS_LABEL[lens]}: <strong className="text-ink">{h.as}</strong></p>}
      {!tried && (
        <div className="relative my-3 flex min-h-0 flex-1 items-center">
          <MouthSide f={mouth.frame} label={`Side view of the mouth saying ${w.word}`} className="block h-full max-h-[300px] w-full" />
          <button type="button" data-key=" " onClick={() => void mouth.play(1)} aria-label="Hear it" className="absolute bottom-1 right-6 grid size-16 place-items-center rounded-full bg-accent text-accent-ink"><Volume2 size={26} aria-hidden /></button>
        </div>
      )}
      <p className={`px-6 text-[1.08rem] font-semibold leading-snug ${tried ? "my-auto" : "mb-4"}`}>{w.fix}</p>
      <div className="px-6">
        <SayIt word={w} onCoach={() => void mouth.play(1)} onTake={() => setTried(true)} />
        {kept !== undefined && !tried ? <div className="mt-3"><Next onNext={onNext} /></div> : tried ? (
          <div className="rise mt-3 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => pick(false)} className="min-h-16 rounded-card bg-surface-muted font-display text-[1.3rem] font-bold uppercase">Not yet</button>
            <button type="button" onClick={() => pick(true)} className="min-h-16 rounded-card bg-accent font-display text-[1.3rem] font-bold uppercase text-accent-ink">Got it</button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** Hear a line, say it back. Black on white: it is a page to read from. */
function Echo({ card, live, kept, onMark, onNext }: P<"echo" | "line">) {
  const [turn, setTurn] = useState<"wait" | "coach" | "you">("wait");
  const text = plain(card.text);
  const hear = useCallback(() => { setTurn("coach"); void speak(text).then((ok) => setTurn(ok ? "you" : "wait")); }, [text]);
  useEffect(() => {
    if (!live || kept !== undefined) return;
    const t = setTimeout(hear, 700);
    return () => clearTimeout(t);
  }, [live, kept, hear]);
  return (
    <div className={`flex h-full flex-col bg-ink px-6 pb-6 text-night ${top}`}>
      <p className="tag !text-night">Say it after me</p>
      <h2 className={`my-auto !normal-case !leading-[0.98] ${text.length > 70 ? "text-[2.7rem]" : "text-[3.5rem]"}`}>{text}</h2>
      <p aria-live="polite" className="mb-4 flex min-h-11 items-center gap-3 text-[1.1rem] font-bold">
        <button type="button" data-key=" " onClick={hear} aria-label="Hear it again" className="relative grid size-14 place-items-center rounded-full bg-night text-ink">{turn === "coach" && <span aria-hidden className="ring absolute inset-0 rounded-full border-4 border-night" />}<Volume2 size={24} aria-hidden /></button>
        {turn === "coach" ? "Listen" : "Now you. Out loud."}
      </p>
      <button type="button" data-next onClick={() => { stopSpeaking(); onMark(2); onNext(); }} className="min-h-16 w-full rounded-card bg-night font-display text-[1.35rem] font-bold uppercase text-ink">I said it</button>
    </div>
  );
}

const SECONDS = 8;
/** A face, a line, eight seconds. */
function Talk({ card, kept, onMark, onNext }: P<"talk">) {
  const { c } = card;
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!left) return;
    const t = setTimeout(() => setLeft((x) => (x ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const go = () => { stopSpeaking(); setLeft(SECONDS); };
  const over = left === 0 || kept !== undefined;
  return (
    <div className="flex h-full flex-col justify-end px-6 pb-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/art/${c.face}.webp`)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-top" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/65 via-45% to-night/10" />
      {left !== null && left > 0 && (
        <button type="button" onClick={() => setLeft(0)} aria-label="I’ve answered" className="absolute inset-0 z-10 grid place-items-center bg-night/45">
          <svg aria-hidden viewBox="0 0 100 100" className="col-start-1 row-start-1 w-[62%] -rotate-90"><circle cx="50" cy="50" r="46" fill="none" pathLength={1} strokeWidth="6" strokeDasharray="1" className="stroke-accent" style={{ animation: `clock ${SECONDS}s linear both` }} /></svg>
          <span className="stat col-start-1 row-start-1 text-[8rem] text-accent">{left}</span>
          <span className="tag absolute bottom-14 !text-ink">Tap when you’ve said it</span>
        </button>
      )}
      <p className={`mb-3 text-[1.02rem] ${left ? "invisible" : ""}`}><Inline text={c.scene} /></p>
      <div className="mb-6 flex items-end gap-3">
        <h2 className={`flex-1 !normal-case !leading-[1] ${c.says.length > 80 ? "text-[1.9rem]" : "text-[2.5rem]"}`}>“<Inline text={c.says} />”</h2>
        <button type="button" data-key=" " onClick={() => void speak(plain(c.says), 1, c.face)} aria-label="Hear it" className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-night"><Volume2 size={21} aria-hidden /></button>
      </div>
      <button type="button" data-next onClick={go} className={`${left ? "invisible" : ""} min-h-16 w-full rounded-card bg-accent font-display text-[1.35rem] font-bold uppercase text-accent-ink`}>Answer out loud · {SECONDS} sec</button>
      {over && (
        <div role="status" className={`flood absolute inset-0 z-20 flex flex-col bg-accent px-6 pb-6 text-night ${top}`}>
          <div className="no-bar min-h-0 flex-1 overflow-y-auto"><p className="font-display text-[3.4rem] font-bold uppercase !leading-[0.86]">Did yours do this?</p><p className="mt-6 text-[1.35rem] font-semibold leading-snug"><Inline text={c.good} /></p></div>
          {kept !== undefined ? <Next onNext={onNext} dark /> : (
            <div role="group" aria-label="How did yours go?" className="grid grid-cols-3 gap-2 pt-4">
              {(["Froze", "Nearly", "Had it"] as const).map((l, i) => <button key={l} type="button" data-key={String(i + 1)} onClick={() => { onMark(i === 0 ? 0 : 1); onNext(); }} className="min-h-16 rounded-card bg-night font-display text-[1.25rem] font-bold uppercase text-ink">{l}</button>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const nameOf = (id: string) => REGIONS.find((r) => r.id === id)!.name;
const SHAPES = map.regions as Record<string, string>;
/** Read the line, tap the map. */
function Where({ card, kept, onMark, onNext }: P<"region">) {
  const [pick, setPick] = useState<string | null>(null);
  const over = kept !== undefined;
  const choose = (id: string) => { if (over) return; setPick(id); onMark(id === card.region ? 1 : 0); };
  return (
    <div className={`flex h-full flex-col ${top} pb-6`}>
      <Ask>Where in the US is this?</Ask>
      <h2 className="px-6 text-[2.3rem] !normal-case !leading-[1.02]">{card.line}</h2>
      <p className="mt-3 px-6 text-ink-muted">{card.ask}</p>
      <div className="flex min-h-0 flex-1 items-center">
        <svg viewBox={map.view} aria-hidden className="h-full w-full px-3 py-2">
          {REGIONS.map((r) => {
            const on = card.choices.includes(r.id);
            const tone = over && r.id === card.region ? "fill-accent" : over && r.id === pick ? "fill-ink" : on && !over ? "fill-ink-muted hover:fill-accent cursor-pointer" : "fill-surface-muted";
            return <path key={r.id} data-region={r.id} d={SHAPES[r.id]} strokeWidth={3} strokeLinejoin="round" onClick={() => on && choose(r.id)} className={`stroke-bg transition-colors duration-500 ${tone}`} />;
          })}
        </svg>
      </div>
      <div className="px-6">
        {over ? (
          <div role="status" className="rise">
            <p className="font-display text-[2.6rem] font-bold uppercase leading-[0.9] text-accent">{kept === 1 ? "Right. " : ""}{nameOf(card.region)}</p>
            <p className="mb-5 mt-3 text-[1.05rem]">{card.keep}</p>
            <Next onNext={onNext} />
          </div>
        ) : (
          <ul className="flex flex-wrap gap-2">{card.choices.map((id, i) => <li key={id} className="grow"><button type="button" data-key={String(i + 1)} onClick={() => choose(id)} className="min-h-12 w-full rounded-control bg-surface-muted px-3 font-semibold">{nameOf(id)}</button></li>)}</ul>
        )}
      </div>
    </div>
  );
}

/** Thirty seconds of film, the whole screen. The next card asks about it. */
function Clip({ card, live, onMark, onNext }: P<"clip" | "film">) {
  const v = useRef<HTMLVideoElement>(null);
  const [quiet, setQuiet] = useState(false);
  const [at, setAt] = useState(0);
  const [still, setStill] = useState(true);
  useEffect(() => {
    const el = v.current!;
    if (!live) return el.pause();
    el.muted = false;
    // a browser that wants a tap first gets it without sound, and a button to turn it on
    el.play().catch(() => { el.muted = true; setQuiet(true); el.play().catch(() => {}); });
    return () => el.pause();
  }, [live]);
  const sound = () => { const el = v.current!; el.muted = !el.muted; setQuiet(el.muted); };
  return (
    <div className="h-full bg-night">
      <h2 className="sr-only">{card.film.title}</h2>
      <video ref={v} src={asset(`/watch/clip/${card.film.id}.mp4`)} poster={asset(`/watch/img/${card.film.poster}.webp`)} playsInline preload="auto" aria-label={`Short film: ${card.film.title}`} onPlay={() => setStill(false)} onPause={() => setStill(true)} onTimeUpdate={(e) => setAt(e.currentTarget.currentTime / (e.currentTarget.duration || 1))} onEnded={() => { if (card.film.id.startsWith("toon-")) markToon(card.film.id); onMark(2); }} onClick={(e) => (e.currentTarget.paused ? void e.currentTarget.play().catch(() => {}) : e.currentTarget.pause())} className="h-full w-full object-contain object-top" />
      {still && <button type="button" data-key=" " onClick={() => void v.current!.play().catch(() => {})} aria-label="Play" className="absolute left-1/2 top-[42%] grid size-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-accent-ink"><Play size={38} fill="currentColor" className="ml-1.5" aria-hidden /></button>}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night from-75% to-transparent px-6 pb-6 pt-8">
        <div className="mb-3 h-1 rounded-full bg-ink/25"><span className="block h-full rounded-full bg-accent" style={{ width: `${at * 100}%` }} /></div>
        <div className="flex gap-3">
          <button type="button" onClick={sound} aria-label={quiet ? "Sound on" : "Sound off"} className="grid size-16 shrink-0 place-items-center rounded-card bg-surface-muted">{quiet ? <VolumeX size={24} aria-hidden /> : <Volume2 size={24} aria-hidden />}</button>
          <Next onNext={() => { onMark(2); onNext(); }} label="Your turn" />
        </div>
      </div>
    </div>
  );
}

function FilmCard({ card, onMark, onNext }: P<"clip" | "film">) {
  const { film: f } = card;
  return (
    <div className="flex h-full flex-col justify-end overflow-hidden px-6 pb-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/watch/img/${f.poster}.webp`)} alt="" className="drift absolute inset-0 -z-10 h-full w-full object-cover object-[50%_22%]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/70 via-45% to-night/20" />
      <h2 className="text-[3.6rem] !leading-[0.86]">{f.title}</h2>
      <p className="mb-7 mt-4 text-[1.35rem] font-semibold leading-snug">{f.line}</p>
      <div className="grid grid-cols-2 gap-3">
        <Link href={`/watch?film=${f.id}`} onClick={() => onMark(2)} className="flex min-h-16 items-center justify-center gap-2 rounded-card bg-accent font-display text-[1.3rem] font-bold uppercase text-accent-ink"><Play size={20} fill="currentColor" aria-hidden />{Math.max(1, Math.round(f.dur / 60))} min</Link>
        <Next onNext={() => { onMark(2); onNext(); }} />
      </div>
    </div>
  );
}

/** The country, then the city: the map flies in. */
function City({ card, live, onMark, onNext }: P<"city">) {
  const big = live;
  const [, , w, h] = map.view.split(" ").map(Number);
  const z = 2.7;
  return (
    <div className="flex h-full flex-col justify-end overflow-hidden px-6 pb-6">
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" aria-hidden className="absolute inset-x-0 top-[70px] h-[46%] w-full overflow-visible">
        <g className="zoom" style={{ transform: big ? `translate(${w / 2 - card.x * z}px, ${h / 2 - card.y * z}px) scale(${z})` : "none" }}>
          {REGIONS.map((r) => <path key={r.id} d={SHAPES[r.id]} strokeWidth={1.5} className={`stroke-bg ${r.id === card.region ? "fill-accent" : "fill-surface-muted"}`} />)}
          <circle cx={card.x} cy={card.y} r={9} strokeWidth={4} className="fill-night stroke-ink" />
        </g>
      </svg>
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-bg from-75% to-transparent" />
      <div className="relative">
        <h2 className={`${card.name.length > 14 ? "text-[3.3rem]" : "text-[5rem]"} !leading-[0.84]`}>{card.name}</h2>
        <p className="mb-7 mt-4 text-[1.35rem] font-semibold leading-snug">{card.line}</p>
        <div className="grid grid-cols-2 gap-3">
          <Link href={`/usa?region=${card.region}`} className="grid min-h-16 place-items-center rounded-card bg-surface-muted px-2 text-center font-semibold leading-tight">Work here?</Link>
          <Next onNext={() => { onMark(2); onNext(); }} />
        </div>
      </div>
    </div>
  );
}

/** One reference, as big as the photo allows. Guess it, then turn it over. */
function Flip({ card, kept, onMark, onNext }: P<"flip">) {
  const [over, setOver] = useState(kept !== undefined);
  const say = (m: Mark) => { onMark(m); onNext(); };
  return (
    <div className="h-full [perspective:1600px]">
      <div className={`relative h-full transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none ${over ? "[transform:rotateY(180deg)]" : ""}`}>
        <button type="button" data-key=" " data-next={over ? undefined : true} inert={over} onClick={() => setOver(true)} className={`absolute inset-0 isolate flex flex-col text-left [backface-visibility:hidden] ${top}`}>
          <Room photo={art(card.photo)} />
          <span className="flex min-h-0 flex-1 flex-col justify-end px-6 pb-8">
            <span className="tag mb-3 block text-accent">{card.tag}</span>
            <span className={`block font-display font-bold !leading-[0.92] ${card.front.length > 46 ? "text-[2.9rem]" : card.front.length > 22 ? "text-[3.6rem]" : "text-[4.8rem]"}`}>{card.front}</span>
          </span>
          <span className="block w-full bg-accent py-6 text-center font-display text-[1.6rem] font-bold uppercase text-accent-ink">Turn it over</span>
        </button>
        <div inert={!over} className={`absolute inset-0 flex flex-col bg-ink text-night [backface-visibility:hidden] [transform:rotateY(180deg)] ${top}`}>
          <div className="no-bar my-auto min-h-0 overflow-y-auto px-6 py-4">
            <p className="tag !text-night">{card.front}</p>
            <p className={`mt-3 border-t-2 border-night pt-4 font-display font-bold !leading-[0.98] ${card.big.length > 50 ? "text-[2.4rem]" : "text-[3.2rem]"}`}>{card.big}</p>
            <div className="mt-5 flex items-start gap-3 text-[1.2rem] font-medium leading-snug">{card.hear && <button type="button" onClick={() => void speak(card.hear!, 1, card.by ? "face-m2" : "face-f3")} aria-label={`Hear: ${card.hear}`} className="grid size-11 shrink-0 place-items-center rounded-full bg-night text-ink"><Volume2 size={19} aria-hidden /></button>}<p>{card.body}</p></div>
          </div>
          <div className="grid shrink-0 grid-cols-2 pb-3">
            <button type="button" data-key="1" onClick={() => say(0)} className="min-h-[96px] bg-night/10 font-display text-[1.5rem] font-bold uppercase">New to me</button>
            <button type="button" data-key="2" data-next={over || undefined} onClick={() => say(1)} className="min-h-[96px] bg-accent font-display text-[1.5rem] font-bold uppercase">Knew it</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Push it: right, you'd say it; left, you'd leave it to them. */
function Push({ card, kept, onMark, onNext }: P<"push">) {
  const pick = (say: boolean) => { onMark(say === card.right ? 1 : 0); void speak(card.hear, 1, "face-f3"); };
  return (
    <div className={`flex h-full flex-col ${top}`}>
      <Room photo={art(card.photo)} />
      {!card.photo && <p className="tag px-6 text-accent">{card.tag}</p>}
      <PairPlay text={card.say} tag={card.photo && card.tag} low={!!card.photo} labels={card.labels ?? ["Skip it", "Say it"]} onPick={pick} />
      {kept !== undefined && (
        <Flood right={kept === 1} big={card.head ?? (card.right ? "Say it." : "Skip it.")} onNext={onNext}>
          <Said label={card.right ? "Like this" : card.head ? "Better" : "Say this"} text={card.big}>{card.big}</Said>
          <p className="text-[1.1rem] font-medium">{card.body}</p>
        </Flood>
      )}
    </div>
  );
}

function Fact({ card, onMark, onNext }: P<"fact">) {
  return (
    <div className={`flex h-full flex-col bg-accent px-6 pb-6 text-night ${top}`}>
      <p className="tag !text-night">{card.tag}</p>
      <div className="no-bar my-auto min-h-0 overflow-y-auto py-4">
        <h2 className={`${card.title.length > 26 ? "text-[3.2rem]" : "text-[4.2rem]"} !leading-[0.86]`}>{card.title}</h2>
        <p className="mt-6 text-[1.2rem] font-medium leading-snug">{card.body}</p>
        <p className="mt-5 border-t-2 border-night pt-4 text-[1.15rem] font-bold leading-snug">{card.doThis}</p>
      </div>
      <Next onNext={() => { onMark(2); onNext(); }} dark />
    </div>
  );
}

/** One beat at a time; tap anywhere for the next. */
function Story({ card, kept, onMark, onNext }: P<"story">) {
  const [i, setI] = useState(0);
  const over = i >= card.beats.length || kept !== undefined;
  const step = () => (i + 1 >= card.beats.length ? (setI(i + 1), onMark(2)) : setI(i + 1));
  return (
    <div className={`flex h-full flex-col ${top}`}>
      <div className="px-6"><p className="tag">{card.real ? "True story" : "Composite story"}</p><h2 className="mt-2 text-[1.7rem] text-accent">{card.title}</h2></div>
      <button type="button" data-next onClick={step} aria-label={i + 1 >= card.beats.length ? "So?" : "Go on"} className="flex min-h-0 flex-1 flex-col justify-center px-6 pb-6 text-left">
        <span key={i} aria-live="polite" className={`rise my-auto block font-semibold leading-[1.28] ${(card.beats[i] ?? "").length > 170 ? "text-[1.35rem]" : "text-[1.65rem]"}`}><Inline text={card.beats[Math.min(i, card.beats.length - 1)]} /></span>
        <span aria-hidden className="mb-4 flex gap-1.5">{card.beats.map((_, k) => <span key={k} className={`h-1.5 flex-1 rounded-full ${k <= i ? "bg-accent" : "bg-line"}`} />)}</span>
        <span aria-hidden className="block text-center font-display text-[1.35rem] font-bold uppercase text-ink-muted">Tap for more</span>
      </button>
      {over && (
        <Flood right big="So?" onNext={onNext}>
          <p className="text-[1.6rem] font-semibold leading-snug"><Inline text={card.lesson} /></p>
          <Link href={`/lesson/${card.packId}`} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">Go deeper in the lesson</Link>
        </Flood>
      )}
    </div>
  );
}

/** A founder's own words, with their face. The whole note is one tap away. */
function Note({ card, onMark, onNext }: P<"note">) {
  const done = () => onMark(2);
  return (
    <div className="flex h-full flex-col justify-end px-6 pb-6">
      {card.art && (
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[56%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset(card.art.replace(".webp", "-lg.webp"))} alt="" className="h-full w-full object-cover object-[50%_30%]" />
          <span className="absolute inset-0 bg-gradient-to-t from-bg to-transparent to-50%" />
        </div>
      )}
      <div className="no-bar min-h-0 overflow-y-auto">
        <p className="font-display text-[1.5rem] font-bold uppercase leading-none text-accent">{card.by}</p>
        <p className="mt-1 text-[0.95rem] text-ink-muted">{card.role} and founder</p>
        <blockquote className={`mt-4 font-display font-bold leading-[1.06] ${card.quote.length > 150 ? "text-[1.6rem]" : card.quote.length > 90 ? "text-[1.9rem]" : "text-[2.3rem]"}`}>“{card.quote}”</blockquote>
        <p className="mt-4 text-[1.05rem] leading-snug"><b className="text-accent">Try this. </b>{card.tryThis}</p>
      </div>
      <div className="mt-4 flex flex-col gap-3">
        {card.to && <Link href={card.to.to} onClick={done} className="flex min-h-14 items-center justify-center rounded-card bg-surface px-4 py-2 text-center font-semibold leading-tight">{card.to.label}</Link>}
        <div className="grid grid-cols-2 gap-3">
          <Link href={`/notes#${card.noteId}`} onClick={done} className="grid min-h-16 place-items-center rounded-card bg-surface-muted px-2 text-center font-semibold leading-tight">The whole story</Link>
          <Next onNext={() => { done(); onNext(); }} />
        </div>
      </div>
    </div>
  );
}

/** The last one: a line to take into the day. */
function Line({ card, onMark, onNext }: P<"echo" | "line">) {
  const saved = useKey<SavedPhrase[]>("bp_phrases", []) ?? [];
  const on = saved.some((x) => x.text === card.text && x.packId === card.packId);
  const text = plain(card.text);
  return (
    <div className={`flex h-full flex-col px-6 pb-6 ${top}`}>
      <p className="tag text-accent">Use this one today</p>
      <h2 className={`my-auto !normal-case text-accent !leading-[0.96] ${text.length > 70 ? "text-[3rem]" : "text-[4rem]"}`}>{text}</h2>
      <div className="mb-3 grid grid-cols-2 gap-3">
        <button type="button" data-key=" " onClick={() => void speak(text)} className="flex min-h-14 items-center justify-center gap-2 rounded-card bg-surface-muted font-bold"><Volume2 size={20} aria-hidden />Hear it</button>
        <button type="button" aria-pressed={on} onClick={() => togglePhrase({ text: card.text, packId: card.packId })} className="flex min-h-14 items-center justify-center gap-2 rounded-card bg-surface-muted font-bold"><Bookmark size={20} fill={on ? "currentColor" : "none"} className={on ? "text-accent" : ""} aria-hidden />{on ? "Saved" : "Save it"}</button>
      </div>
      <button type="button" data-next onClick={() => { onMark(2); onNext(); }} className="flex min-h-16 w-full items-center justify-center gap-2 rounded-card bg-accent font-display text-[1.35rem] font-bold uppercase text-accent-ink"><Check size={22} aria-hidden />I’ll use it</button>
    </div>
  );
}
