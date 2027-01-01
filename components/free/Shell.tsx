import Image from "next/image";
import Link from "next/link";
import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { Brand } from "@/components/brand/Mark";
import { ButtonLink, buttonClass } from "@/components/ui/Button";
import { AppNav } from "@/components/shell/AppNav";
import { APP, asset } from "@/lib/base";
import { graph, type Ld } from "@/lib/ld";
import { SELLER, SUPPORT, TRIAL_DAYS } from "@/lib/members/plans";
import { guides } from "@/lib/free";

const link = "underline decoration-line decoration-2 underline-offset-4 hover:decoration-accent";
const rooms = () => [["/speak/", "Speak"], ...(guides().length ? [["/guides/", "Guides"]] : []), ["/lessons/", "Lessons"], ["/videos/", "Videos"]];

/** Around every page anyone can read without joining: plain HTML first, so a reader without JavaScript loses nothing. In the phone apps it is a screen like the others. */
export function Free({ ld, trail, children, wide }: { ld: Ld[]; trail?: [string, string?][]; children: ReactNode; wide?: boolean }) {
  const width = wide ? "max-w-[1100px]" : "max-w-[760px]";
  if (APP) return <div className="min-h-dvh pt-[env(safe-area-inset-top)] lg:pl-[232px]"><AppNav /><main className={`mx-auto w-full px-5 pb-28 pt-7 ${width}`}>{children}</main></div>;
  return (
    <div className="min-h-dvh">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph(...ld)).replace(/</g, "\\u003c") }} />
      <header className="border-b border-line pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex min-h-16 w-full max-w-[1100px] flex-wrap items-center gap-x-2 px-5 py-2 sm:gap-x-6">
          <Link href="/" aria-label="Uprooters Club, home" className="mr-auto"><Brand size={28} /></Link>
          <nav aria-label="Read" className="flex gap-1 max-sm:order-3 max-sm:-mx-2 max-sm:w-[calc(100%+1rem)] max-sm:justify-between max-sm:gap-0">
            {rooms().map(([href, name]) => <Link key={href} href={href} className="grid min-h-12 place-items-center px-3 font-semibold max-sm:px-2 text-ink-muted hover:text-ink">{name}</Link>)}
          </nav>
          <Link href="/start/" className={buttonClass("primary", "!min-h-11 !px-4 !text-[0.82rem]")}>Start free</Link>
        </div>
      </header>
      <main className={`mx-auto w-full px-5 pb-16 pt-7 lg:pt-10 ${width}`}>
        {trail && (
          <nav aria-label="Where you are" className="mb-5 text-[0.85rem] text-ink-muted">
            <ol className="flex flex-wrap gap-x-2">{trail.map(([name, href], i) => <li key={name} className="flex gap-x-2">{i > 0 && <span aria-hidden>/</span>}{href ? <Link href={href} className={link}>{name}</Link> : <span aria-current="page">{name}</span>}</li>)}</ol>
          </nav>
        )}
        {children}
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-[1100px] flex-wrap gap-x-6 gap-y-3 px-5 py-8 text-[0.9rem] text-ink-muted">
          {[...rooms(), ["/notes/", "Founders’ notes"], ["/join/", "Join"], ["/terms/", "Terms"], ["/privacy/", "Privacy"], ["/delete/", "Delete your account"]].map(([href, name]) => <Link key={href} href={href} className={link}>{name}</Link>)}
          <a href={`mailto:${SUPPORT}`} className={link}>{SUPPORT}</a>
          <span className="w-full">Uprooters Club is made by {SELLER}. Pictures and voices are made with AI.</span>
        </div>
      </footer>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mt-10"><h2 className="mb-4 text-[1.9rem]">{title}</h2>{children}</section>;
}
/** The answer, before anything else: what someone came for, and what an AI app will quote. */
export const Short = ({ children }: { children: ReactNode }) => <p className="rounded-card border-l-4 border-accent bg-surface p-5 text-[1.15rem] leading-relaxed">{children}</p>;
export const Say = ({ lines }: { lines: readonly string[] }) => <ul className="flex flex-col gap-2">{lines.map((x) => <li key={x} className="rounded-control bg-surface px-5 py-3 text-[1.05rem]">{/^[“"]/.test(x) ? x : `“${x}”`}</li>)}</ul>;
export function Table({ head, rows }: { head: readonly string[]; rows: readonly (readonly string[])[] }) {
  return (
    <div className="overflow-x-auto rounded-card border border-line">
      <table className="w-full text-left text-[0.98rem]">
        <thead><tr>{head.map((h) => <th key={h} scope="col" className="border-b border-line bg-surface px-4 py-3 font-bold">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r.join("|")} className="border-b border-line align-top last:border-0">{r.map((c, i) => <td key={i} className="px-4 py-3">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
export function Faq({ items, title = "Questions people ask" }: { items: { q: string; a: string }[]; title?: string }) {
  return <Section title={title}>{items.map((x) => <div key={x.q} className="mb-6"><h3 className="mb-2 !font-sans text-[1.1rem] !normal-case !leading-snug !tracking-normal">{x.q}</h3><p>{x.a}</p></div>)}</Section>;
}
export interface Tile {
  href: string; title: string; line?: string; img: string;
  /** what it takes, before the tap: whether it is free, how long, for whom; and what members do with it after */
  facts?: { free?: string; time: string; level?: string; after?: string };
}
const pill = "rounded-full px-2.5 py-1 text-[0.82rem] font-bold leading-none";
/** Pictures that link on. `tall`: video covers. */
export function Tiles({ items, tall, label }: { items: Tile[]; tall?: boolean; label?: string }) {
  const small = tall || items.some((x) => x.facts?.after);
  return (
    <ul aria-label={label} className={`grid ${small ? "grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4" : "gap-4 sm:grid-cols-2"}`}>
      {items.map((x) => (
        <li key={x.href}>
          <Link href={x.href} prefetch={false} className="group flex h-full flex-col overflow-hidden rounded-card bg-surface hover:bg-surface-muted">
            <span className={`relative block w-full ${tall ? "aspect-[4/5]" : small ? "aspect-[4/3]" : "aspect-[16/9]"}`}>
              <Image src={asset(x.img)} alt="" fill unoptimized loading="lazy" className={tall ? "object-cover" : "object-cover object-[50%_22%]"} />
              {x.facts?.free && !APP && <span className={`absolute left-2.5 top-2.5 bg-accent text-accent-ink ${pill}`}>{x.facts.free}</span>}
            </span>
            <span className={`flex flex-1 flex-col ${small ? "p-3 sm:p-4" : "p-4"}`}>
              <span className="font-semibold leading-snug">{x.title}</span>
              {x.line && <span className="mt-1 text-[0.9rem] text-ink-muted">{x.line}</span>}
              {x.facts && <span className="mt-auto flex flex-wrap gap-1.5 pt-3">{[x.facts.level, x.facts.time].filter(Boolean).map((f) => <span key={f} className={`bg-surface-muted text-ink group-hover:bg-line ${pill}`}>{f}</span>)}</span>}
              {x.facts?.after && <span className="mt-3 border-t border-line pt-2.5 text-[0.84rem] leading-snug text-ink-muted">{x.facts.after}{!APP && <span className="mt-0.5 flex items-center gap-1 font-semibold text-ink"><Lock size={13} aria-hidden />Members</span>}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
/** One way in, at the end of a page. */
export function WayIn({ title, text, cta = "Start free", href = "/start/" }: { title: string; text: string; cta?: string; href?: string }) {
  if (APP) return null; // they are in already, and the Android app may not speak of joining
  return (
    <section className="mt-12 rounded-card bg-lens-tint p-6 lg:p-8">
      <h2 className="mb-3 text-[2rem]">{title}</h2>
      <p className="mb-5">{text} Your first lesson is free, and no card is needed for it. After that, membership starts with {TRIAL_DAYS} free days.</p>
      <ButtonLink href={href}>{cta}</ButtonLink>
    </section>
  );
}
