/** A ring in as many parts as there are things to do; each fills by itself. */
const C = 60, R = 51, GAP = 9; // degrees between two parts
const p = (deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return `${(C + R * Math.cos(a)).toFixed(2)} ${(C + R * Math.sin(a)).toFixed(2)}`; };
const arc = (from: number, to: number) => `M ${p(from)} A ${R} ${R} 0 ${to - from > 180 ? 1 : 0} 1 ${p(to)}`;

export function Ring({ parts, children, className = "" }: { parts: number[]; children: React.ReactNode; className?: string }) {
  const each = 360 / parts.length, gap = parts.length > 1 ? GAP : 0.01;
  return (
    <span className={`relative grid shrink-0 place-items-center ${className}`}>
      <svg viewBox="0 0 120 120" aria-hidden className="absolute inset-0 h-full w-full" fill="none" strokeWidth="11" strokeLinecap="round">
        {parts.map((v, i) => {
          const a = i * each + gap, b = (i + 1) * each - gap, d = arc(a, b);
          return <g key={i}><path d={d} stroke="var(--line)" />{v > 0 && <path d={d} pathLength={100} stroke="var(--accent)" strokeDasharray={`${Math.min(1, v) * 100} 200`} className="ring-fill" />}</g>;
        })}
      </svg>
      <span className="relative">{children}</span>
    </span>
  );
}
