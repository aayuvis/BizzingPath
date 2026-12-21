/** Four quarters: Learn → Practice → Apply → Prove (BUILD.md §6.6). */
const STATES = ["learn", "practice", "apply", "prove"] as const;
export type MasteryState = (typeof STATES)[number] | null;

export function MasteryRing({ state, color, size = 36 }: { state: MasteryState; color: string; size?: number }) {
  const reached = state ? STATES.indexOf(state) + 1 : 0;
  const r = 15;
  const c = 2 * Math.PI * r;
  const seg = c / 4;
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" role="img" aria-label={state ? `Mastery: ${state}` : "Not started"}>
      {STATES.map((s, i) => (
        <circle
          key={s}
          cx="18"
          cy="18"
          r={r}
          fill="none"
          stroke={i < reached ? color : "var(--line)"}
          strokeWidth="3.5"
          strokeDasharray={`${seg - 2.5} ${c - seg + 2.5}`}
          strokeDashoffset={-i * seg}
          transform="rotate(-90 18 18)"
        />
      ))}
    </svg>
  );
}
