import Link from "next/link";
import type { ReactNode } from "react";

/** One primary action per screen (THEME.md UX §1); everything else is secondary. */
const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-5 font-semibold transition-colors duration-150 disabled:opacity-50";
const styles = {
  primary: "bg-accent text-accent-ink hover:brightness-110",
  secondary: "border border-line bg-surface text-ink hover:border-accent",
  ghost: "text-accent hover:underline underline-offset-4",
};

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: keyof typeof styles;
  className?: string;
}) {
  return (
    <Link href={href} className={`${base} ${styles[variant]} ${className}`}>
      {children}
    </Link>
  );
}

export function buttonClass(variant: keyof typeof styles = "primary", extra = "") {
  return `${base} ${styles[variant]} ${extra}`;
}

/** Eyebrow: small caps label with a brass rule before it. */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`flex items-center gap-2.5 text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-ink-muted ${className}`}>
      <span aria-hidden className="h-px w-4 bg-brass" />
      {children}
    </p>
  );
}
