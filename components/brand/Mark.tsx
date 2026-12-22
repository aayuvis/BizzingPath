import { asset } from "@/lib/base";

/**
 * The Uprooters Club mark: a U pulled up by its roots, with a new leaf on it. Drawn in code by tools/art/logo.cjs.
 */
export function Mark({ size = 28, title }: { size?: number; title?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={asset("/brand/mark.svg")} width={size} height={size} alt={title ?? ""} aria-hidden={title ? undefined : true}
      className="shrink-0" decoding="async" />
  );
}

/** The wordmark is always set by the app, never drawn by a model. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display font-bold whitespace-nowrap uppercase tracking-[0.02em] ${className}`}>
      Uprooters <span className="text-accent">Club</span>
    </span>
  );
}

export function Brand({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Mark size={size} />
      <Wordmark className="text-[1.4rem] leading-none" />
    </span>
  );
}
