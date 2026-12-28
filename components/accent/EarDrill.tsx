"use client";
import { useCallback, useEffect, useState } from "react";
import { Volume2, X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { COACH, phonesOf, type Sound } from "@/lib/accent/data";
import { partAt } from "@/lib/accent/mouth";
import { speak, stopSpeaking, warm } from "@/lib/speech/device";
import { MouthCard } from "./MouthPlayer";

type Lesson = Pick<Sound, "title" | "how" | "trick" | "pairs" | "demo">;
const deal = (s: Lesson, n: number) => {
  const p = [...s.pairs, ...s.pairs].slice(0, n).map((x) => ({ pair: x, said: Math.random() < 0.5 ? 0 : 1, r: Math.random() }));
  return p.sort((a, b) => a.r - b.r);
};

/** Two words, one is said: which? You cannot say a difference you cannot hear. */
export function EarDrill({ sound, home, rounds: ROUNDS = 8, onDone, onNext, onClose }: { sound: Lesson; /** what this sound is where they learned English */ home?: { at: string; text: string }; rounds?: number; onDone: (score: number) => void; /** a course goes on from here */ onNext?: () => void; onClose: () => void }) {
  const [rounds, setRounds] = useState(() => deal(sound, ROUNDS));
  const [at, setAt] = useState(-1);
  const [pick, setPick] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const r = rounds[at];
  const say = useCallback((w: string) => void speak(w, 1, COACH), []);
  useEffect(() => {
    warm();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", key);
    return () => {
      removeEventListener("keydown", key);
      stopSpeaking();
    };
  }, [onClose]);
  const go = (n: number) => {
    setPick(null);
    setAt(n);
    if (rounds[n]) say(rounds[n].pair[rounds[n].said]);
    else onDone(score);
  };
  const choose = (i: number) => {
    if (pick !== null) return say(r.pair[i]); // after the answer, both can be compared
    setPick(i);
    if (i === r.said) setScore(score + 1);
  };
  return (
    <div role="dialog" aria-modal="true" aria-label={sound.title} className="fixed inset-0 z-50 overflow-y-auto bg-bg">
      <div className="mx-auto flex min-h-dvh max-w-[620px] flex-col px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-[max(env(safe-area-inset-top),12px)]">
        <header className="mb-5 flex items-center justify-between">
          <button type="button" onClick={onClose} aria-label="Close" className="-ml-2 grid size-12 place-items-center rounded-full"><X size={24} aria-hidden /></button>
          {r && <span className="stat text-[1.5rem] text-ink-muted">{at + 1}/{ROUNDS}</span>}
        </header>
        {at < 0 ? (
          <div className="flex flex-1 flex-col">
            <h1 className="text-[2.6rem]">{sound.title}</h1>
            <div className={`mt-4 grid items-start gap-3 ${sound.demo.length > 1 ? "grid-cols-2" : ""}`}>{sound.demo.map((d) => <MouthCard key={d.word} word={d.word} at={phonesOf(d.word).indexOf(d.hold)} tip slow />)}</div>
            {home && <p className="mt-3 rounded-card border border-line p-5 text-[1.05rem] leading-snug"><b className="mb-1 block text-[0.95rem] text-ink-muted">{home.at}</b>{home.text}</p>}
            <p className="mt-3 rounded-card bg-surface p-5 text-[1.1rem] font-semibold leading-snug">{home && <b className="mb-1 block text-[0.95rem] text-accent">Here</b>}{sound.how}</p>
            <p className="mb-5 mt-3 rounded-card bg-lens-tint p-5 text-[1.05rem]">{sound.trick}</p>
            {sound.pairs.length > 0
              ? <button type="button" onClick={() => go(0)} className={buttonClass("primary", "mt-auto min-h-14 w-full")}>Can you hear it?</button>
              : <button type="button" onClick={onNext ?? onClose} className={buttonClass("primary", "mt-auto min-h-14 w-full")}>{onNext ? "Now say it" : "Got it"}</button>}
          </div>
        ) : r ? (
          <div key={at} className="rise flex flex-1 flex-col">
            {pick !== null && <div className="my-auto grid grid-cols-2 gap-3 pb-3">{r.pair.map((w, i) => <MouthCard key={w} word={w} at={partAt(...r.pair)[i]} tip slow />)}</div>}
            {pick === null && <button type="button" onClick={() => say(r.pair[r.said])} aria-label="Hear it again" className="mx-auto my-auto grid size-36 place-items-center rounded-full bg-accent text-accent-ink"><Volume2 size={60} aria-hidden /></button>}
            <div className="grid grid-cols-2 gap-3">
              {r.pair.map((w, i) => (
                <button key={w} type="button" onClick={() => choose(i)} className={`min-h-28 rounded-card px-2 font-display text-[2rem] font-bold ${pick === null ? "bg-surface hover:bg-surface-muted" : i === r.said ? "bg-accent text-accent-ink" : i === pick ? "bg-surface text-danger ring-2 ring-danger" : "bg-surface text-ink-muted"}`}>{w}</button>
              ))}
            </div>
            <button type="button" disabled={pick === null} onClick={() => go(at + 1)} className={buttonClass("primary", `mt-4 min-h-14 w-full ${pick === null ? "invisible" : ""}`)}>Next</button>
          </div>
        ) : (
          <div className="rise flex flex-1 flex-col justify-center">
            <p className="stat text-[7rem] text-accent">{score}<span className="text-[2.4rem] text-ink-muted">/{ROUNDS}</span></p>
            <h1 className="mb-8 mt-2 text-[2.4rem]">{score >= ROUNDS - 1 ? "You can hear it. Now say it." : "Your ear is still learning"}</h1>
            <button type="button" onClick={onNext ?? onClose} className={buttonClass("primary", "w-full")}>{onNext ? "Now say it" : "Done"}</button>
            <button type="button" onClick={() => { setRounds(deal(sound, ROUNDS)); setScore(0); setPick(null); setAt(-1); }} className={buttonClass("ghost", "mt-2 w-full")}>Go again</button>
          </div>
        )}
      </div>
    </div>
  );
}
