"use client";
import { useRef, useState } from "react";
import { Inline } from "@/components/content/Inline";
import type { Card } from "@/lib/feed";

const FAR = 90;

/** One line. Push it: right, it lands here; left, it falls flat. The colour comes in with it. */
export function PairPlay({ card, onPick, compact }: { card: Card & { kind: "pair" }; onPick: (lands: boolean) => void; compact?: boolean }) {
  const [dx, setDx] = useState(0);
  const [held, setHeld] = useState(false);
  const from = useRef<number | null>(null);
  const end = () => {
    if (from.current === null) return;
    from.current = null;
    setHeld(false);
    if (Math.abs(dx) > FAR) onPick(dx > 0);
    setDx(0);
  };
  const ease = held ? "" : "transition-all duration-200";
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      <div
        data-card="pair"
        onPointerDown={(e) => { from.current = e.clientX; setHeld(true); e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => from.current !== null && setDx(e.clientX - from.current)}
        onPointerUp={end}
        onPointerCancel={end}
        className="relative flex flex-1 cursor-grab touch-pan-y select-none flex-col justify-center px-6 active:cursor-grabbing"
      >
        <span aria-hidden className={`absolute inset-y-0 right-0 bg-accent ${ease}`} style={{ width: Math.max(0, dx) * 1.25 }} />
        <span aria-hidden className={`absolute inset-y-0 left-0 bg-ink ${ease}`} style={{ width: Math.max(0, -dx) * 1.25 }} />
        <p className={`relative font-display font-bold leading-[1.02] ${ease} ${compact ? "my-8 text-[1.9rem]" : card.text.length > 110 ? "text-[2rem]" : card.text.length > 60 ? "text-[2.5rem]" : "text-[3.2rem]"}`} style={{ transform: `translateX(${dx * 0.5}px) rotate(${dx / 40}deg)` }}>
          <Inline text={card.text} />
        </p>
      </div>
      <div className={`grid shrink-0 grid-cols-2 ${compact ? "gap-3 px-6 pb-6" : ""}`}>
        {([[false, "Falls flat", "bg-surface-muted", "ArrowLeft"], [true, "Lands", "bg-accent text-accent-ink", "ArrowRight"]] as const).map(([v, label, tone, k]) => (
          <button key={label} type="button" data-key={k} onClick={() => onPick(v)} className={`font-display text-[1.6rem] font-bold uppercase ${tone} ${compact ? "min-h-16 rounded-card" : "min-h-[104px] pb-3"}`}>{label}</button>
        ))}
      </div>
    </div>
  );
}
