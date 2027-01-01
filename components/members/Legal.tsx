import Link from "next/link";
import { Brand } from "@/components/brand/Mark";

/** A plain page of short sections. The words are in lib/members/legal.ts. */
export function Legal({ title, updated, sections }: { title: string; updated: string; sections: { h: string; p: string[] }[] }) {
  return (
    <main className="mx-auto w-full max-w-[680px] px-5 pb-16 pt-[calc(env(safe-area-inset-top)+32px)]">
      <Link href="/today" aria-label="Uprooters Club, Today" className="mb-10 inline-block"><Brand size={30} /></Link>
      <h1 className="mb-2 text-[2.8rem] lg:text-[3.4rem]">{title}</h1>
      <p className="mb-8 text-[0.92rem] text-ink-muted">Last updated {updated}</p>
      {sections.map((s) => (
        <section key={s.h} className="mb-8">
          <h2 className="mb-3 text-[1.5rem]">{s.h}</h2>
          {s.p.map((p) => <p key={p} className="mb-3">{p}</p>)}
        </section>
      ))}
    </main>
  );
}
