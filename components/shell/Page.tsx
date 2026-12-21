import type { ReactNode } from "react";

/** One screen's frame: a huge condensed title, a wide grid-ready column. No subtitle. */
export function Page({ eyebrow, title, children, hero, right }: { eyebrow?: string; title?: string; children: ReactNode; hero?: ReactNode; right?: ReactNode }) {
  return (
    <main className="w-full pb-28 lg:pb-16">
      {hero}
      <div className="mx-auto w-full max-w-[1040px] px-5 pt-7 lg:px-10 lg:pt-10">
        {(title || eyebrow) && (
          <header className="mb-7 flex items-end justify-between gap-4">
            <div>
              {eyebrow && <p className="tag mb-1.5">{eyebrow}</p>}
              {title && <h1 className="text-[2.6rem] lg:text-[3.4rem]">{title}</h1>}
            </div>
            {right}
          </header>
        )}
        {children}
      </div>
    </main>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-card bg-surface p-5 ${className}`}>{children}</section>;
}
