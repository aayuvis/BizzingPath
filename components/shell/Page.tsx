import type { ReactNode } from "react";
import { Eyebrow } from "@/components/ui/Button";

/** One screen's frame: eyebrow, a display title, a 720px column. */
export function Page({ eyebrow, title, children, hero }: { eyebrow?: string; title?: string; children: ReactNode; hero?: ReactNode }) {
  return (
    <main className="w-full pb-28 lg:pb-16">
      {hero}
      <div className="mx-auto w-full max-w-[720px] px-5 pt-8 lg:pt-10">
        {eyebrow && <Eyebrow className="mb-2">{eyebrow}</Eyebrow>}
        {title && <h1 className="mb-6 text-[1.85rem] lg:text-[2.2rem]">{title}</h1>}
        {children}
      </div>
    </main>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-card border border-line bg-surface p-5 ${className}`}>{children}</section>;
}
