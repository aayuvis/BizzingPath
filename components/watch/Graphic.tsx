"use client";
import type { CSSProperties, ReactNode } from "react";
import type { FilmData } from "./Film";

/** A picture that explains: which kind (k), its words, and how far it has got (n). */
export interface Gfx {
  k: string; h?: string; t?: string; a?: string; b?: string; who?: string; note?: string; to?: string;
  n?: number; on?: number; cut?: number; ans?: number; stop?: number; keep?: number;
  few?: number; many?: number; la?: string; lb?: string;
  pts?: [string, number[]][]; hub?: string; near?: string; far?: string; hot?: string;
  items?: (string | [string, number, string])[]; tails?: string[]; l?: string[]; r?: string[]; x?: string[]; y?: string[]; cells?: string[];
}
const wait = (i: number, step = 90): CSSProperties => ({ animationDelay: `${i * step}ms` });
const Big = ({ children, className = "" }: { children: ReactNode; className?: string }) => <p className={`font-display text-[3.1rem] font-bold uppercase leading-[0.95] lg:text-[5.4rem] ${className}`}>{children}</p>;
const Note = ({ children }: { children?: string }) => children ? <p className="pt-2 text-[0.95rem] text-ink-muted lg:text-[1.1rem]">{children}</p> : null;
const Head = ({ children }: { children: ReactNode }) => <p className="mb-4 font-display text-[1.7rem] font-bold uppercase leading-none lg:text-[2.4rem]">{children}</p>;
/** Fixed scatter, so a dot never jumps between two frames. */
const spot = (i: number, s: number) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

export function Graphic({ g, film, text, p }: { g: Gfx; film: FilmData; text: string; p: number }) {
  const items = g.items ?? [];
  const n = g.n ?? 0;
  const tight = items.length > 3;
  switch (g.k) {
    case "place":
      return <p className="rise mt-auto self-start bg-accent px-3 py-1.5 font-display text-[1.5rem] font-bold uppercase leading-none text-accent-ink lg:text-[2rem]">{g.t}</p>;
    case "title":
      return <Big className="pop text-[4.6rem] text-accent lg:text-[8.5rem]">{film.title}</Big>;
    case "law":
      return <Big className="rise max-w-[16ch] text-accent">{g.t}</Big>;
    case "say": {
      // a quote inside a quote takes single marks
      const words = text.replace(/(^|\s)["“]/g, "$1‘").replace(/["”]/g, "’").split(" ");
      return (
        <figure className="mt-auto">
          <blockquote className="font-display text-[2.6rem] font-bold leading-[1.02] lg:text-[4.2rem]">
            “{words.map((w, i) => <span key={i} className={`transition-colors duration-150 ${p * words.length >= i - 0.4 ? "text-accent" : "text-ink/35"}`}>{w}{i < words.length - 1 ? " " : ""}</span>)}”
          </blockquote>
          <figcaption className="mt-3 text-[1.05rem] font-semibold">{g.who}</figcaption>
        </figure>
      );
    }
    case "big":
      return <div className="space-y-3"><Big className="rise text-ink/60">{g.a}</Big><Big className="rise text-accent"><span style={wait(8)} className="rise inline-block">{g.b}</span></Big><Note>{g.note}</Note></div>;
    case "test":
      return <div className="rise rounded-[22px] bg-accent p-6 text-accent-ink lg:p-10"><p className="mb-3 text-[1.05rem] font-bold">The test</p><Big className="lg:text-[4.4rem]">{g.t}</Big></div>;

    case "list":
      return (
        <div>
          <Head>{g.h}</Head>
          <ol className={tight ? "space-y-1.5" : "space-y-2.5"}>
            {items.map((x, i) => {
              const now = i === n - 1;
              return (
                <li key={i} className={`rise flex items-center gap-4 rounded-card px-4 transition-all duration-500 lg:gap-6 lg:px-6 ${now ? `bg-accent text-accent-ink ${tight ? "py-3.5" : "py-6"}` : `${tight ? "py-2.5" : "py-3.5"} ${i < n ? "bg-surface-muted" : "bg-surface/80 text-ink-muted"}`}`} style={wait(i, 140)}>
                  <span className={`stat transition-all duration-500 ${now ? (tight ? "text-[2.6rem]" : "text-[3.6rem]") : tight ? "text-[1.6rem]" : "text-[2rem]"}`}>{i + 1}</span>
                  <span className={`font-display font-bold uppercase leading-none transition-all duration-500 ${now ? (tight ? "text-[1.6rem] lg:text-[2.4rem]" : "text-[2.1rem] lg:text-[3rem]") : tight ? "text-[1.2rem] lg:text-[1.7rem]" : "text-[1.5rem] lg:text-[2rem]"}`}>{x as string}</span>
                </li>
              );
            })}
          </ol>
        </div>
      );
    case "strike": {
      const cut = g.cut ? Math.min(g.cut, Math.floor(p * 1.15 * (g.cut + 1))) : 0;
      return (
        <ul className="flex flex-wrap gap-2.5 lg:gap-3">
          {items.map((x, i) => {
            const gone = (i * 7) % 11 < cut && i !== 3;
            const kept = !!g.cut && cut >= g.cut && i === 3;
            return <li key={i} style={wait(i, 70)} className={`rise rounded-control px-4 py-2.5 font-display text-[1.6rem] font-bold uppercase leading-none transition-all duration-300 lg:text-[2.4rem] ${kept ? "scale-110 bg-accent text-accent-ink" : gone ? "bg-surface text-ink-muted/50 line-through decoration-accent decoration-[3px]" : "bg-surface-muted"}`}>{x as string}</li>;
          })}
        </ul>
      );
    }
    case "split":
      return (
        <div className="grid gap-3 lg:grid-cols-2">
          {[g.l!, g.r!].map(([h, t], i) => t === "…" ? null : (
            <div key={i} style={wait(i, 700)} className={`rise flex min-h-[8.5rem] flex-col justify-between rounded-[22px] p-5 lg:min-h-[16rem] lg:p-7 ${i ? "bg-accent text-accent-ink" : "bg-surface-muted"}`}>
              <p className="text-[1rem] font-semibold lg:text-[1.2rem]">{h}</p>
              <p className="font-display text-[2.1rem] font-bold leading-[1] lg:text-[3.4rem]">{t}</p>
            </div>
          ))}
          <Note>{g.note}</Note>
        </div>
      );
    case "lines": {
      const all = g.pts!, y = (v: number) => 58 - v * 0.54, x = (i: number, len: number) => 2 + (i * 96) / (len - 1);
      const tone = (i: number) => (i === (g.on ?? all.length - 1) ? "var(--accent)" : "#9CA3AD");
      return (
        <figure>
          <Head>{g.h}</Head>
          <svg viewBox="0 0 100 62" className="w-full" role="img" aria-label={all.map(([l]) => l).join(", ")}>
            <path d="M2 58H98" stroke="#3A3F47" strokeWidth="0.6" />
            {all.map(([l, v], i) => <polyline key={l} pathLength={1} points={v.map((p, k) => `${x(k, v.length)},${y(p)}`).join(" ")} fill="none" stroke={tone(i)} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" className="film-draw" style={wait(i, 900)} />)}
          </svg>
          <p className="flex justify-between text-[0.9rem] text-ink-muted lg:text-[1.1rem]">{g.x!.map((t) => <span key={t}>{t}</span>)}</p>
          <figcaption className="mt-3 space-y-1.5 text-[1.05rem] font-semibold lg:text-[1.3rem]">{all.map(([l], i) => <span key={l} className="flex items-center gap-2.5"><i className="h-1.5 w-7 shrink-0 rounded-full" style={{ background: tone(i) }} />{l}</span>)}</figcaption>
          <Note>{g.note}</Note>
        </figure>
      );
    }
    case "net": {
      const at = (i: number, of: number, r: number) => [50 + Math.cos((i / of) * 6.283 + r) * r, 40 + Math.sin((i / of) * 6.283 + r) * r * 0.82];
      const ring = (of: number, r: number, hot: boolean) => Array.from({ length: of }, (_, i) => { const [x, y] = at(i, of, r); return <g key={`${r}${i}`} className="rise" style={wait(i, 90)}><path d={`M50 40L${x} ${y}`} stroke={hot ? "var(--accent)" : "#3A3F47"} strokeWidth={hot ? 0.7 : 0.4} /><circle cx={x} cy={y} r={hot ? 2.8 : 2.1} fill={hot ? "var(--accent)" : "#8A919C"} /></g>; });
      return (
        <figure>
          <Head>{g.h}</Head>
          <svg viewBox="0 0 100 80" className="mx-auto max-h-[40dvh] w-full" role="img" aria-label={`${g.hub}, ${g.near}, ${g.far}`}>{ring(13, 44, g.hot === "far")}{ring(5, 19, g.hot === "near")}<circle cx="50" cy="40" r="5" fill="var(--ink)" /></svg>
          <figcaption className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-1 text-[1.05rem] font-semibold lg:text-[1.3rem]"><span>{g.hub}</span><span className={g.hot === "near" ? "text-accent" : "text-ink-muted"}>{g.near}</span><span className={g.hot === "far" ? "text-accent" : "text-ink-muted"}>{g.far}</span></figcaption>
        </figure>
      );
    }
    case "bars": {
      const top = Math.max(...(items as [string, number, string][]).map((x) => x[1]));
      return (
        <div>
          <Head>{g.h}</Head>
          <ul className={tight ? "space-y-2.5" : "space-y-5"}>
            {(items as [string, number, string][]).map(([label, v, said], i) => (
              <li key={i} className="rise" style={wait(i, 650)}>
                <p className="mb-1.5 flex items-end justify-between gap-4 text-[1.1rem] font-semibold leading-tight lg:text-[1.4rem]"><span>{label}</span><span className={`stat text-right leading-none ${said.length > 12 ? "text-[1.4rem] lg:text-[2.2rem]" : tight ? "shrink-0 text-[1.7rem] lg:text-[2.4rem]" : "shrink-0 text-[2.4rem] lg:text-[3.4rem]"}`}>{said}</span></p>
                <div className={`overflow-hidden rounded-[8px] bg-surface ${tight ? "h-4 lg:h-6" : "h-7 lg:h-10"}`}><div className="film-wide h-full origin-left rounded-[8px]" style={{ width: `${(v / top) * 100}%`, background: i === (g.on ?? items.length - 1) ? "var(--accent)" : "#6B7280", ...wait(i, 650) }} /></div>
              </li>
            ))}
          </ul>
          <Note>{g.note}</Note>
        </div>
      );
    }
    case "rise":
      return (
        <div>
          <Head>{g.h}</Head>
          <div className="grid h-[40dvh] max-h-[380px] grid-cols-4 items-end gap-2.5 lg:gap-5">
            {(items as [string, number, string][]).map(([label, v, cap], i) => (
              <div key={i} className="flex h-full flex-col justify-end">
                <p className="rise mb-2 text-[0.92rem] font-bold leading-tight lg:text-[1.2rem]" style={wait(i, 650)}>{cap}</p>
                <div className="film-grow origin-bottom rounded-t-[10px]" style={{ height: `${v * 0.68}%`, background: i === items.length - 1 ? "var(--danger)" : "var(--accent)", opacity: 0.55 + i * 0.15, ...wait(i, 650) }} />
                <p className="mt-2 text-[0.85rem] text-ink-muted">{label}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[0.8rem] text-ink-muted">{g.note}</p>
        </div>
      );
    case "chain":
      return (
        <ol className="space-y-0">
          {items.map((x, i) => (
            <li key={i} className={`transition-opacity duration-300 ${i < n ? "opacity-100" : "opacity-0"}`} style={{ marginLeft: `${i * 5}%` }}>
              {i > 0 && <p className="py-1 pl-5 font-display text-[1.25rem] font-bold uppercase leading-none text-accent">{g.h}</p>}
              <p className={`rounded-card px-4 py-3 font-display text-[1.45rem] font-bold uppercase leading-none lg:text-[2.2rem] ${i === items.length - 1 ? "bg-accent text-accent-ink" : "bg-surface-muted"}`}>{x as string}</p>
            </li>
          ))}
        </ol>
      );
    case "echo": {
      const tails = g.tails!;
      const shown = Math.min(tails.length, Math.ceil(p * tails.length + 0.01));
      return <ul className="space-y-1.5">{tails.slice(0, shown).map((x, i) => <li key={i} className="rise font-display text-[1.75rem] font-bold uppercase leading-none lg:text-[3rem]"><span className="text-accent">{g.t}</span> {x}</li>)}</ul>;
    }

    case "dots": {
      const dot = (i: number, enemy: boolean) => {
        const c = enemy ? 4 + spot(i, 1) * 44 : 72 + (i % 4) * 6;
        const r = enemy ? 12 + spot(i, 2) * 76 : 24 + Math.floor(i / 4) * 10;
        const go = Math.min(1, p * 1.3);
        const x = enemy ? c + go * (52 - c) * 0.72 : c - go * 8;
        const y = enemy ? r + go * (50 - r) * 0.7 : r;
        return <circle key={`${enemy}${i}`} cx={x} cy={y} r={enemy ? 1.15 : 1.35} fill={enemy ? "#FF7A7A" : "var(--accent)"} />;
      };
      return (
        <figure>
          <svg viewBox="0 0 100 100" className="mx-auto max-h-[46dvh] w-full" role="img" aria-label={`${g.la} and ${g.lb}`}>
            <path d="M40 0 C47 16 46 30 50 37 L66 34 C70 20 66 10 72 0Z" fill="#2A2E35" /><path d="M40 100 C46 84 45 70 50 63 L66 66 C70 80 66 90 72 100Z" fill="#2A2E35" />
            {Array.from({ length: g.many! }, (_, i) => dot(i, true))}{Array.from({ length: g.few! }, (_, i) => dot(i, false))}
          </svg>
          <figcaption className="mt-2 flex flex-wrap gap-x-5 text-[1rem] font-semibold"><span className="text-danger">{g.lb}</span><span className="text-accent">{g.la}</span><span className="font-normal text-ink-muted">{g.note}</span></figcaption>
        </figure>
      );
    }
    case "noise":
      return (
        <div className="relative">
          <svg viewBox="0 0 100 80" className="mx-auto max-h-[46dvh] w-full" aria-hidden>
            {Array.from({ length: 120 }, (_, i) => {
              const go = g.to ? Math.min(1, Math.max(0, p * 2.2 - spot(i, 3) * 0.5)) : 0;
              const x = spot(i, 1) * 100, y = spot(i, 2) * 80;
              return <circle key={i} cx={x + (50 - x) * go} cy={y + (40 - y) * go} r={0.7 + spot(i, 4)} fill={go > 0.9 ? "var(--accent)" : "#9CA3AD"} className={g.to ? "" : "film-jit"} style={g.to ? undefined : { animationDelay: `${-spot(i, 5) * 2}s` }} />;
            })}
          </svg>
          {g.to && p > 0.6 && <div className="absolute inset-0 grid place-items-center"><Big className="pop rounded-card bg-accent px-5 py-4 text-accent-ink">{g.to}</Big></div>}
        </div>
      );
    case "slides": {
      const total = g.n!;
      return (
        <ol className="mx-auto grid w-full max-w-[560px] grid-cols-3 gap-2.5 lg:gap-3">
          {Array.from({ length: total }, (_, i) => {
            const ans = i + 1 === g.ans, gone = !!g.stop && i + 1 > g.stop;
            return (
              <li key={i} style={wait(i, 110)} className={`rise relative grid aspect-[4/3] place-items-center rounded-[10px] p-2 text-center transition-opacity duration-700 ${ans ? "bg-accent text-accent-ink" : "bg-surface-muted"} ${gone ? "opacity-20" : ""}`}>
                <span className="absolute left-2 top-1.5 text-[0.8rem] font-bold">{i + 1}</span>
                <span className="font-display text-[1.15rem] font-bold uppercase leading-none lg:text-[2rem]">{ans ? "The answer" : "Background"}</span>
              </li>
            );
          })}
        </ol>
      );
    }
    case "crowd":
      return (
        <div className="mx-auto grid w-full max-w-[560px] grid-cols-8 gap-2 lg:gap-3">
          {Array.from({ length: n }, (_, i) => {
            const live = !g.keep || (i * 11) % 40 < g.keep;
            return <span key={i} style={{ transitionDelay: `${i * 35}ms`, ...wait(i, 22) }} className={`rise grid aspect-square place-items-center rounded-[8px] transition-all duration-500 ${live ? (g.keep ? "bg-accent" : "bg-surface-muted") : "scale-75 bg-surface opacity-30"}`}><span className={`h-[38%] w-[52%] rounded-[2px] ${live && g.keep ? "bg-accent-ink/70" : "bg-ink-muted/60"}`} /></span>;
          })}
        </div>
      );
    case "matrix":
      return (
        <div className="mx-auto w-full max-w-[720px]">
          <div className="grid grid-cols-[4.6rem_1fr_1fr] gap-2 lg:grid-cols-[8rem_1fr_1fr] lg:gap-3">
            <span />{g.x!.map((x) => <span key={x} className="pb-1 text-center text-[0.95rem] font-bold lg:text-[1.2rem]">{x}</span>)}
            {g.y!.map((y, r) => [
              <span key={y} className="self-center text-[0.9rem] font-bold leading-tight lg:text-[1.2rem]">{y}</span>,
              ...[0, 1].map((c) => {
                const i = r * 2 + c, hot = g.on === i || (g.on === undefined && n > i);
                const seen = !g.cells || g.on === i || (n >= 4) || (n >= 1 && i === 2) || (n >= 2 && i === 3);
                return (
                  <div key={i} style={wait(i, 160)} className={`rise grid min-h-[6.6rem] place-items-center rounded-card p-3 text-center transition-colors duration-500 lg:min-h-[10rem] ${hot ? "bg-accent text-accent-ink" : "bg-surface-muted"}`}>
                    <span className={`font-display text-[1.25rem] font-bold leading-[1.02] transition-opacity duration-500 lg:text-[1.9rem] ${seen ? "" : "opacity-0"}`}>{g.cells ? g.cells[i] : n > i ? "One product" : ""}</span>
                  </div>
                );
              }),
            ])}
          </div>
        </div>
      );
    case "heard": {
      const people = 24, lit = Math.round(people * Math.min(1, n * 0.23) * Math.min(1, p * 1.6));
      return (
        <div>
          <div className="mx-auto grid w-full max-w-[600px] grid-cols-8 gap-2.5 lg:gap-4">
            {Array.from({ length: people }, (_, i) => {
              const on = (i * 7) % people < lit;
              return <svg key={i} viewBox="0 0 24 30" aria-hidden><circle cx="12" cy="8" r="6.2" fill={on ? "var(--accent)" : "#3A3F47"} className="transition-[fill] duration-500" /><path d="M1 30c0-9 5-13 11-13s11 4 11 13z" fill={on ? "var(--accent)" : "#3A3F47"} className="transition-[fill] duration-500" /></svg>;
            })}
          </div>
          <p className="mt-5 text-center font-display text-[1.7rem] font-bold uppercase lg:text-[2.4rem]">{n > 1 ? "Said until you are bored" : "Said once"}</p>
        </div>
      );
    }
    default:
      return null;
  }
}
