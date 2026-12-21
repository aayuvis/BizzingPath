"use client";
import { useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { Inline } from "@/components/content/Inline";
import type { LineCard } from "@/lib/daily";

const FAR = 90;

/** One line. Swipe or tap: right, it lands here; left, it doesn't. */
export function SwipeCard({ card, onPick, compact = false }: { card: LineCard; onPick: (lands: boolean) => void; compact?: boolean }) {
  const [dx, setDx] = useState(0);
  const [gone, setGone] = useState(false);
  const from = useRef<number | null>(null);
  const pick = (lands: boolean) => {
    if (gone) return;
    setGone(true);
    setDx(lands ? 500 : -500);
    navigator.vibrate?.(12);
    setTimeout(() => onPick(lands), 160);
  };
  const end = () => {
    if (from.current === null) return;
    from.current = null;
    if (Math.abs(dx) > FAR) pick(dx > 0);
    else setDx(0);
  };
  const lean = Math.max(-1, Math.min(1, dx / FAR));
  return (
    <div className="overflow-x-clip">
      <div
        onPointerDown={(e) => { from.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => from.current !== null && setDx(e.clientX - from.current)}
        onPointerUp={end}
        onPointerCancel={end}
        className={`pop relative flex touch-pan-y select-none flex-col justify-between rounded-[22px] bg-surface-muted p-6 ${compact ? "min-h-[230px]" : "min-h-[340px]"} ${gone ? "transition-transform duration-200" : dx === 0 ? "transition-transform duration-200" : ""} cursor-grab active:cursor-grabbing`}
        style={{ transform: `translateX(${dx}px) rotate(${dx / 28}deg)` }}
      >
        <p className="tag">{card.topic}</p>
        <p className={`my-5 font-semibold leading-[1.22] ${card.text.length > 90 ? "text-[1.35rem]" : "text-[1.7rem]"}`}><Inline text={card.text} /></p>
        <p aria-hidden className="flex h-7 justify-between font-display text-[1.25rem] font-bold uppercase">
          <span style={{ opacity: Math.max(0, -lean) }}>Falls flat</span>
          <span className="text-accent" style={{ opacity: Math.max(0, lean) }}>Lands</span>
        </p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => pick(false)} className="flex min-h-16 items-center justify-center gap-2 rounded-card bg-surface-muted font-display text-[1.3rem] font-bold uppercase hover:bg-line"><X size={20} aria-hidden /> Falls flat</button>
        <button type="button" onClick={() => pick(true)} className="flex min-h-16 items-center justify-center gap-2 rounded-card bg-accent font-display text-[1.3rem] font-bold uppercase text-accent-ink hover:brightness-110"><Check size={20} aria-hidden /> Lands</button>
      </div>
    </div>
  );
}
