"use client";
import { useEffect, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import { speak, stopSpeaking, warm } from "@/lib/speech/device";

/** Reads its lines one after another; tap again to stop. */
export function Listen({ lines, label, voice, onLine }: { lines: string[]; label: string; voice?: string; onLine?: (i: number) => void }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    warm();
    return stopSpeaking;
  }, []);
  const toggle = async () => {
    if (on) {
      stopSpeaking();
      return setOn(false);
    }
    setOn(true);
    for (const [i, l] of lines.entries()) {
      onLine?.(i);
      if (!(await speak(l, 1, voice))) break;
    }
    setOn(false);
  };
  return (
    <button type="button" onClick={toggle} aria-pressed={on} aria-label={label} className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-[0.9rem] font-bold ${on ? "bg-accent text-accent-ink" : "bg-surface-muted text-accent hover:bg-line"}`}>
      {on ? <Square size={14} fill="currentColor" aria-hidden /> : <Volume2 size={17} aria-hidden />} {on ? "Stop" : "Listen"}
    </button>
  );
}
