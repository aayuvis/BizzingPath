import Link from "next/link";
import type { ReactNode } from "react";

/** One primary action per screen: the volt block. Everything else is quieter. */
const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-5 text-[0.95rem] font-bold uppercase tracking-[0.06em] transition-[filter,background-color,border-color] duration-150 active:scale-[0.99] disabled:opacity-40";
const styles = {
  primary: "bg-accent text-accent-ink hover:brightness-110",
  secondary: "bg-surface-muted text-ink hover:bg-line",
  ghost: "text-accent hover:underline underline-offset-4",
};

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
  onClick,
}: {
  href: string;
  onClick?: () => void;
  children: ReactNode;
  variant?: keyof typeof styles;
  className?: string;
}) {
  return (
    <Link href={href} onClick={onClick} className={`${base} ${styles[variant]} ${className}`}>
      {children}
    </Link>
  );
}

export function buttonClass(variant: keyof typeof styles = "primary", extra = "") {
  return `${base} ${styles[variant]} ${extra}`;
}

/** A label: compact, uppercase, wide-tracked (globals.css .tag). */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`tag ${className}`}>{children}</p>;
}

/** A big number with its unit and label — the Performance building block. */
export function Stat({ value, unit, label, tone = "ink", className = "" }: { value: ReactNode; unit?: string; label: string; tone?: "ink" | "accent"; className?: string }) {
  return (
    <div className={className}>
      <p className={`stat text-[2.4rem] ${tone === "accent" ? "text-accent" : "text-ink"}`}>
        {value}
        {unit && <span className="ml-1 text-[1.1rem] text-ink-muted">{unit}</span>}
      </p>
      <p className="tag mt-1">{label}</p>
    </div>
  );
}
