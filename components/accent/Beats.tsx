/** A word as its beats: the strong one is big and lit, the rest are small. */
export function Beats({ say, stress, size = "lg" }: { say: string[]; stress: number; size?: "lg" | "sm" }) {
  const lg = size === "lg";
  return (
    <span className={`flex flex-wrap items-end ${lg ? "gap-1.5" : "gap-1"}`}>
      {say.map((b, i) => (
        <span key={i} className={`font-display font-bold leading-none ${i === stress ? `rounded-control bg-accent uppercase text-accent-ink ${lg ? "px-3.5 py-3 text-[2.9rem]" : "px-1.5 py-1 text-[1.15rem]"}` : `rounded-control bg-surface-muted lowercase text-ink ${lg ? "px-2.5 py-2.5 text-[1.6rem]" : "px-1.5 py-1 text-[0.95rem]"}`}`}>{b}</span>
      ))}
    </span>
  );
}
