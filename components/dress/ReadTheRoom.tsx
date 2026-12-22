"use client";
/** Read the room: a photograph of the room, three ways to be dressed for it, one tap. */
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { DRESS, type Look } from "@/lib/dress/data";

const mix = <T,>(xs: readonly T[]) => xs.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
const pic = (o: string, k: string) => asset(`/dress/${o}-${k}.webp`);

export function ReadTheRoom({ onDone, onClose }: { onDone: (score: number) => void; onClose: () => void }) {
  const [rounds, setRounds] = useState(() => mix(DRESS.occasions).map((o) => ({ o, looks: mix<Look>(["under", "a", "over"]) })));
  const [at, setAt] = useState(0);
  const [pick, setPick] = useState<Look | null>(null);
  const [score, setScore] = useState(0);
  const r = rounds[at];
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", key); document.body.style.overflow = ""; };
  }, [onClose]);
  useEffect(() => { // the next room is ready before it is asked for
    const n = rounds[at + 1];
    if (n) ["room", ...n.looks].forEach((k) => { new Image().src = pic(n.o.id, k); });
  }, [at, rounds]);
  const choose = (k: Look) => { if (pick) return; setPick(k); if (k === "a") setScore(score + 1); };
  const go = () => { setPick(null); setAt(at + 1); if (at + 1 === rounds.length) onDone(score); };
  const again = () => { setRounds(mix(rounds).map((x) => ({ ...x, looks: mix(x.looks) }))); setAt(0); setScore(0); };
  return (
    <div role="dialog" aria-modal="true" aria-label="Read the room" className="fixed inset-0 z-50 overflow-y-auto bg-bg">
      <div className="mx-auto flex min-h-dvh max-w-[620px] flex-col lg:max-w-[1080px] px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-[max(env(safe-area-inset-top),12px)]">
        <header className="mb-3 flex items-center justify-between">
          <button type="button" autoFocus onClick={onClose} aria-label="Close" className="-ml-2 grid size-12 place-items-center rounded-full"><X size={24} aria-hidden /></button>
          {r && <span className="stat text-[1.5rem] text-ink-muted">{at + 1}/{rounds.length}</span>}
        </header>
        {r ? (
          <div key={at} className="rise flex flex-1 flex-col lg:my-auto lg:grid lg:flex-none lg:grid-cols-[4fr_5fr] lg:grid-rows-[auto_1fr] lg:gap-x-6">
            <div className="relative isolate flex min-h-[200px] flex-1 flex-col justify-end overflow-hidden rounded-card p-4 lg:row-span-2 lg:aspect-[4/5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pic(r.o.id, "room")} alt={`The room: ${r.o.name}`} className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_42%]" />
              <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night/90 via-night/20 to-transparent" />
              <h1 className="text-[2.2rem] leading-none">{r.o.name}</h1>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 lg:mt-0 lg:gap-3">
              {r.looks.map((k, i) => (
                <button key={k} type="button" onClick={() => choose(k)} disabled={!!pick} aria-label={`Outfit ${i + 1}`} className={`relative overflow-hidden rounded-card transition-opacity ${pick && k === "a" ? "ring-4 ring-accent" : pick === k ? "ring-4 ring-ink" : pick ? "opacity-35" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={pic(r.o.id, k)} alt="" className="aspect-[3/5] w-full object-cover" />
                </button>
              ))}
            </div>
            <div aria-live="polite" className="mt-4 flex min-h-[10.5rem] flex-col justify-between gap-4">
              {pick ? <><p className="rise text-[1.15rem] font-semibold leading-snug">{pick === "a" ? `Yes. ${r.o.rule}` : r.o[pick].say}{pick !== "a" && <span className="mt-1 block font-normal text-ink-muted">{r.o.rule}</span>}</p>
                <button type="button" onClick={go} className={buttonClass("primary", "min-h-14 w-full")}>Next</button></> : <p className="text-[1.15rem] font-semibold">What do you wear?</p>}
            </div>
          </div>
        ) : (
          <div className="rise mx-auto flex w-full max-w-[620px] flex-1 flex-col justify-center">
            <p className="stat text-[7rem] leading-none text-accent">{score}<span className="text-[3rem] text-ink-muted">/{rounds.length}</span></p>
            <h1 className="mt-3 text-[2.4rem]">{score === rounds.length ? "You read every room" : score > 4 ? "You read most rooms" : "Now you know what to look for"}</h1>
            <div className="mt-8 grid gap-3"><button type="button" onClick={onClose} className={buttonClass("primary", "min-h-14")}>Done</button><button type="button" onClick={again} className={buttonClass("secondary", "min-h-14")}>Play again</button></div>
          </div>
        )}
      </div>
    </div>
  );
}
