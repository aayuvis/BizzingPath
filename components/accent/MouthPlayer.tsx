"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Turtle, Volume2 } from "lucide-react";
import { COACH, MOUTH, TIMING, phonesOf } from "@/lib/accent/data";
import { frameAt, hold } from "@/lib/accent/mouth";
import { heardAt, speak } from "@/lib/speech/device";
import { MouthFront, MouthSide, TongueFront } from "./Mouth";

/** The mouth follows the coach's voice; when it stops, it holds the sound that was picked. */
export function useMouth(word: string, first: number) {
  const phones = phonesOf(word);
  const [at, setAt] = useState(first);
  const [ms, setMs] = useState<number | null>(null);
  const turn = useRef(0);
  useEffect(() => () => void turn.current++, []);
  const play = useCallback(
    async (rate = 1) => {
      const me = ++turn.current;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const t = TIMING[word];
      const tick = () => {
        if (turn.current !== me) return;
        const now = heardAt();
        if (now !== null) {
          // calmer on request: one held shape per sound, no movement between them
          const i = t.findIndex((x, n) => now >= x && now < (t[n + 1] ?? 0));
          setMs(still ? (i < 0 ? null : (t[i] + t[i + 1]) / 2) : now);
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      await speak(word, rate, COACH);
      if (turn.current !== me) return;
      turn.current++;
      setMs(null);
    },
    [word],
  );
  const f = ms === null ? hold(phones[at]) : frameAt(word, ms);
  return { frame: f, now: ms === null ? at : f.at, playing: ms !== null, play, pick: (i: number) => { turn.current++; setMs(null); setAt(i); } };
}

/** The big one, on a word: side view, mirror view, every sound to tap, and what to do with it. */
export function MouthStage({ mouth, phones, onStop }: { mouth: ReturnType<typeof useMouth>; phones: string[][]; onStop: () => void }) {
  const { frame, now, playing, play, pick } = mouth;
  const flat = phones.flat();
  const m = MOUTH[flat[now] ?? "M"];
  const starts = phones.map((_, i) => phones.slice(0, i).flat().length);
  return (
    <section aria-label="Your mouth" className="mt-4 overflow-hidden rounded-card bg-surface">
      <div className="flex items-center gap-1 pr-3">
        <MouthSide f={frame} label={`Side view of the mouth for the sound ${m.label}`} className="block h-[238px] min-w-0 flex-1 lg:h-[272px]" />
        <div className="flex w-[104px] shrink-0 flex-col gap-2 lg:w-[132px]">
          {[["Lips", MouthFront] as const, ["Tongue", TongueFront] as const].map(([name, View]) => (
            <figure key={name} className="relative overflow-hidden rounded-[12px]"><View f={frame} className="block w-full" /><figcaption className="absolute bottom-1 left-1.5 rounded-full bg-bg/75 px-2 text-[0.75rem] font-bold leading-5">{name}</figcaption></figure>
          ))}
          <button type="button" onClick={() => void play(1)} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-surface-muted px-3 font-bold text-accent"><Volume2 size={18} aria-hidden />Hear it</button>
          <button type="button" onClick={() => void play(0.5)} className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-surface-muted px-3 font-bold text-accent"><Turtle size={18} aria-hidden />Slow</button>
        </div>
      </div>
      <div className="p-4 pt-3">
        <p className="flex min-h-[4.2rem] items-start gap-3" aria-live="off">
          <span className="font-display text-[2.1rem] font-bold leading-none text-accent">{now < 0 ? "" : m.label}</span>
          <span className="text-[1.05rem] font-semibold leading-snug">{now < 0 ? "" : m.tip}</span>
        </p>
        <div role="group" aria-label="Sounds" className="flex flex-wrap gap-x-3 gap-y-1.5">
          {phones.map((b, i) => (
            <span key={i} className="flex gap-1">
              {b.map((p, j) => {
                const n = starts[i] + j;
                return <button key={j} type="button" aria-pressed={n === now} onClick={() => { onStop(); pick(n); }} className={`min-h-11 min-w-9 rounded-control px-1.5 font-bold ${n === now ? "bg-accent text-accent-ink" : "bg-surface-muted"}`}>{MOUTH[p].label.split(" ").pop()}</button>;
              })}
            </span>
          ))}
        </div>
        <span className="sr-only" data-playing={playing} />
      </div>
    </section>
  );
}

/** A small one: a word, held on one sound; tap to hear and see it said. */
export function MouthCard({ word, at, tip, slow }: { word: string; at: number; tip?: boolean; slow?: boolean }) {
  const { frame, now, play } = useMouth(word, at);
  const m = MOUTH[phonesOf(word)[at]];
  return (
    <button type="button" onClick={() => void play(slow ? 0.6 : 1)} aria-label={`See ${word}`} className="flex w-full flex-col overflow-hidden rounded-card bg-surface text-left hover:bg-surface-muted">
      <span className="relative block w-full"><MouthSide f={frame} label={`Side view of the mouth for the sound ${m.label}`} className="block w-full" /><span className="absolute right-1.5 top-1.5 flex flex-col gap-1.5"><MouthFront f={frame} className="h-10" />{m.poses[0].sides !== undefined && <TongueFront f={frame} className="h-10" />}</span></span>
      {tip && (
        <span className="block p-3">
          <span className="flex items-baseline justify-between gap-2"><span className={`font-display text-[1.9rem] font-bold leading-none ${now === at ? "text-accent" : ""}`}>{m.label}</span><span className="flex items-center gap-1.5 text-[0.95rem] font-bold text-accent"><Volume2 size={16} aria-hidden />{word}</span></span>
          <span className="mt-2 block text-[0.95rem] font-semibold leading-snug">{m.tip}</span>
        </span>
      )}
    </button>
  );
}
