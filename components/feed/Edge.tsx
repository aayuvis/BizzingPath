import { ROUND, type Mark } from "@/lib/feed";

/** The round, drawn round the edge of the screen: twelve strokes, clockwise from the top left. */
export function Edge({ ids, marks, at, radius = 26 }: { ids: string[]; marks: Record<string, Mark>; at: number; radius?: number }) {
  return (
    <svg aria-hidden className="edge pointer-events-none absolute inset-0 z-30 h-full w-full">
      {Array.from({ length: ROUND }, (_, i) => {
        const m = marks[ids[i]];
        const tone = m === 1 || m === 2 ? "stroke-accent" : m === 0 ? "stroke-ink" : i < at ? "stroke-ink-muted" : i === at ? "stroke-accent now" : "stroke-line";
        return <rect key={i} rx={radius} fill="none" strokeWidth={5} strokeLinecap="butt" pathLength={ROUND} strokeDasharray={`0.93 ${ROUND - 0.93}`} strokeDashoffset={-i} className={tone} />;
      })}
    </svg>
  );
}
