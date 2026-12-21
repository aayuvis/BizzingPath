import { asset } from "@/lib/base";

/**
 * The BizzingPath mark — a route that rises in two steps into an arrow and ends on a brass point.
 * Painted once (tools/art/gen.py `mark-a`), cut and sized by tools/art/process.py.
 */
export function Mark({ size = 28, title }: { size?: number; title?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={asset("/brand/mark.webp")} width={size} height={size} alt={title ?? ""} aria-hidden={title ? undefined : true}
      className="shrink-0 rounded-[22%]" decoding="async" />
  );
}

/** The wordmark is always set by the app, never drawn by a model. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display font-bold uppercase tracking-[0.02em] ${className}`}>
      Bizzing<span className="text-accent">Path</span>
    </span>
  );
}

export function Brand({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Mark size={size} />
      <Wordmark className="text-[1.5rem] leading-none" />
    </span>
  );
}
