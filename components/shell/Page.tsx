import type { ReactNode } from "react";

/** One screen's frame: a serif title, an optional eyebrow, a 720px column. */
export function Page({ eyebrow, title, children }: { eyebrow?: string; title: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[720px] px-5 pb-28 pt-8 lg:pb-16 lg:pt-12">
      {eyebrow && <p className="mb-1 text-[0.8rem] font-medium uppercase tracking-[0.08em] text-ink-muted">{eyebrow}</p>}
      <h1 className="mb-6 text-[1.9rem] font-semibold lg:text-[2.3rem]">{title}</h1>
      {children}
    </main>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-surface p-5 ${className}`}>{children}</section>;
}
