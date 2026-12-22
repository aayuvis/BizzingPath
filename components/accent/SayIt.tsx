"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, Play, Square } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { COACH, type Word } from "@/lib/accent/data";
import { decode, peakOf, record, type Take } from "@/lib/accent/mic";
import { clipId } from "@/lib/speech/clips";
import { stopSpeaking } from "@/lib/speech/device";

/** Say it, then see and hear yours beside the coach's. The take lives in memory until the word is left. */
export function SayIt({ word, onTake, onCoach }: { word: Word; onTake: () => void; onCoach: () => void }) {
  const [state, setState] = useState<"idle" | "rec" | "wait" | "off">("idle");
  const [take, setTake] = useState<Take | null>(null);
  const [model, setModel] = useState<number[]>([]);
  const stop = useRef<(() => void) | null>(null);
  const held = useRef<Take | null>(null);
  const mine = useRef<HTMLAudioElement | null>(null);
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    fetch(asset(`/audio/${clipId(word.word, COACH)}.mp3`)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then(decode).then((s) => !gone.current && setModel(s)).catch(() => {});
    return () => {
      gone.current = true;
      stop.current?.();
      mine.current?.pause();
      held.current?.free();
      held.current = null;
    };
  }, [word]);

  const start = async () => {
    stopSpeaking();
    mine.current?.pause();
    setState("wait");
    try {
      const r = await record();
      if (gone.current) return r.stop();
      stop.current = r.stop;
      setState("rec");
      const t = await r.done;
      stop.current = null;
      if (gone.current) return t.free();
      held.current?.free();
      held.current = t;
      setTake(t);
      setState("idle");
      onTake();
    } catch {
      setState("off");
      onTake();
    }
  };
  const play = () => {
    stopSpeaking();
    mine.current?.pause();
    mine.current = new Audio(take!.url);
    void mine.current.play().catch(() => {});
  };

  if (state === "off") return <p className="rounded-card bg-surface p-4 text-[0.95rem]">The microphone is off for this site. Say it out loud with the coach, then judge it yourself.</p>;
  const late = take && take.shape.length && model.length && word.say.length > 1 ? peakOf(take.shape) - peakOf(model) : 0;
  return (
    <div>
      {take && state !== "rec" && (
        <div className="rise mb-3 rounded-card bg-surface p-4">
          {take.shape.length ? (
            <>
              <Row label="Coach" shape={model} lit onPlay={() => { mine.current?.pause(); onCoach(); }} />
              <Row label="You" shape={take.shape} onPlay={play} />
              {Math.abs(late) > 0.22 && <p className="mt-2 text-[0.95rem] font-semibold">Your loudest moment comes {late < 0 ? "early" : "late"}. Push {word.say[word.stress].toUpperCase()}.</p>}
            </>
          ) : <p className="text-[0.95rem]">That was too quiet to hear. Try again, closer to the microphone.</p>}
        </div>
      )}
      {state === "rec" ? (
        <button type="button" onClick={() => stop.current?.()} className="flex min-h-14 w-full items-center justify-center gap-3 rounded-control bg-danger font-bold text-accent-ink"><Square size={18} fill="currentColor" aria-hidden />Tap when you’ve said it</button>
      ) : (
        <button type="button" disabled={state === "wait"} onClick={start} className={buttonClass(take ? "secondary" : "primary", "min-h-14 w-full")}><Mic size={20} aria-hidden />{take ? "Say it again" : "Say it"}</button>
      )}
      {!take && <p className="mt-2 text-center text-[0.85rem] text-ink-muted">Your voice stays on this device and is deleted when you move on.</p>}
    </div>
  );
}

function Row({ label, shape, lit, onPlay }: { label: string; shape: number[]; lit?: boolean; onPlay: () => void }) {
  const top = shape.indexOf(Math.max(...shape));
  return (
    <div className="flex items-center gap-3 py-1">
      <button type="button" onClick={onPlay} aria-label={`Play ${label.toLowerCase()}`} className={`grid size-11 shrink-0 place-items-center rounded-full ${lit ? "bg-accent text-accent-ink" : "bg-ink text-bg"}`}><Play size={18} fill="currentColor" className="ml-0.5" aria-hidden /></button>
      <span className="w-12 shrink-0 text-[0.9rem] font-bold">{label}</span>
      <span aria-hidden className="flex h-12 min-w-0 flex-1 items-center gap-px">
        {shape.map((v, i) => <span key={i} className={`flex-1 rounded-full ${Math.abs(i - top) < 4 ? (lit ? "bg-accent" : "bg-ink") : "bg-line"}`} style={{ height: `${Math.max(6, v * 100)}%` }} />)}
      </span>
    </div>
  );
}
