"use client";
/** The styling guide: build an outfit, five days from a few pieces, how it fits, colors, and the small things. */
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Scissors, Undo2 } from "lucide-react";
import { asset } from "@/lib/base";
import { DRESS } from "@/lib/dress/data";
import { GUIDE, judge, MAN, outfits, shopping, SLOTS, swap, wear, worn, type Outfit, type Piece, type Slot, type Who } from "@/lib/dress/guide";

const chip = (on: boolean) => `min-h-12 shrink-0 rounded-control px-4 text-[0.95rem] font-bold transition-colors ${on ? "bg-ink text-bg" : "bg-surface-muted hover:bg-line"}`;
const small = (s: string) => s.toLowerCase().replace(/\bt-shirt/, "T-shirt");
const named = (id: string) => DRESS.occasions.find((o) => o.id === id)!.name;
const LABEL: Record<Slot, string> = { layer: "Jacket", top: "Top", bottom: "Bottom", shoes: "Shoes" };
const H2 = "mb-4 mt-12 text-[1.9rem]";

function Photo({ who, piece, className = "" }: { who: Who; piece: Piece; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={asset(`/dress/wear/${who}-${piece.id}.webp`)} alt={piece.name} loading="lazy" className={`aspect-square w-full object-cover ${className}`} />;
}

export function GuideView({ who }: { who: Who }) {
  const g = GUIDE[who];
  const [on, setOn] = useState<Outfit>(() => wear(who, g.start));
  const [goal, setGoal] = useState<string>();
  const [tries, setTries] = useState(1);
  const builder = useRef<HTMLElement>(null);
  const all = useMemo(() => outfits(who), [who]);
  const list = useMemo(() => shopping(who), [who]);
  const v = judge(on);
  const fix = v.ok ? undefined : swap(who, on);
  const put = (o: Outfit) => { setGoal(undefined); setOn(o); };
  /** Another outfit that works for the day, and not the one that is on. */
  const dress = (id: string) => {
    const fit = all.filter((o) => judge(o).for.includes(id) && worn(o).some((p) => p.id !== on[p.slot]?.id));
    setGoal(id);
    setOn(fit[(tries * 17) % fit.length]);
    setTries(tries + 1);
  };
  const turn = (s: Slot, by: number) => {
    const row: (Piece | undefined)[] = [...(s === "layer" ? [undefined] : []), ...g.pieces.filter((p) => p.slot === s)];
    const at = row.findIndex((p) => p?.id === on[s]?.id);
    const next = row[(at + by + row.length) % row.length];
    put({ ...on, [s]: next, ...(s === "top" && !next?.whole && !on.bottom ? { bottom: g.pieces.find((p) => p.slot === "bottom") } : {}) });
  };
  return (
    <>
      <Link href="/dress" className="-ml-2 mb-3 inline-flex min-h-11 items-center gap-2 rounded-control px-2 font-bold text-ink-muted hover:text-ink"><ArrowLeft size={18} aria-hidden />Dress sharp</Link>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[2.6rem] leading-[0.9] lg:text-[4rem]">The styling guide</h1>
        <nav aria-label="Whose clothes" className="grid grid-cols-2 gap-1 rounded-control bg-surface p-1">
          {(["men", "women"] as const).map((w) => <Link key={w} href={`/dress/guide/${w}`} aria-current={w === who ? "page" : undefined} className={`grid min-h-12 place-items-center rounded-[9px] px-6 font-bold ${w === who ? "bg-accent text-accent-ink" : "hover:bg-surface-muted"}`}>{w === "men" ? "Men" : "Women"}</Link>)}
        </nav>
      </div>

      <section ref={builder} aria-label="Build an outfit" className="scroll-mt-4">
        <p className="mb-3 font-semibold">16 pieces, {all.length} outfits. Where to?</p>
        <div role="group" aria-label="Dress me for" className="no-bar -mx-5 mb-4 flex gap-2 overflow-x-auto scroll-px-5 px-5 lg:mx-0 lg:gap-1.5 lg:px-0 lg:[&>button]:px-3">
          {DRESS.occasions.map((o) => <button key={o.id} type="button" aria-pressed={goal === o.id} onClick={() => dress(o.id)} className={chip(goal === o.id)}>{o.name}</button>)}
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,min(520px,62vh))_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-8">
          <h2 aria-live="polite" className="sticky top-0 z-10 -mb-2 bg-bg py-2 text-[2.1rem] leading-none lg:static lg:mb-0 lg:py-0 lg:col-start-2 lg:text-[3rem]">{v.ok ? `${v.name}. It works.` : "Two different days."}</h2>
          <div className="grid grid-cols-2 gap-1.5 overflow-hidden rounded-card lg:col-start-1 lg:row-span-2 lg:row-start-1">
            {SLOTS.map((s) => {
              const p = s === "bottom" && on.top?.whole ? undefined : on[s];
              const bad = v.apart?.some((x) => x.id === p?.id);
              return (
                <div key={s} role="group" aria-label={LABEL[s]} className={`relative ${p ? "bg-[#E8E6E1] text-[#15161A]" : "bg-surface"}`}>
                  {p ? <Photo key={p.id} who={who} piece={p} className="rise" /> : <p className="grid aspect-square place-items-center p-6 text-center font-semibold text-ink-muted">{s === "layer" ? "No jacket" : "The dress does both"}</p>}
                  {bad && <span aria-hidden className="pointer-events-none absolute inset-0 border-4 border-[#E5484D]" />}
                  {(p || s === "layer") && (
                    <div className="flex items-center justify-between gap-1 p-1.5 pt-0">
                      {([[-1, "Previous", ChevronLeft], [0, "", ChevronLeft], [1, "Next", ChevronRight]] as const).map(([by, name, Icon]) => !by ? <p key={by} className="flex min-h-[2.4em] flex-1 items-center justify-center text-center text-[0.88rem] font-bold leading-[1.15]">{p?.name}</p> : <button key={by} type="button" aria-label={`${name} ${LABEL[s].toLowerCase()}`} onClick={() => turn(s, by)} className="grid size-11 shrink-0 place-items-center rounded-full bg-night/85 text-ink hover:bg-night"><Icon size={22} aria-hidden /></button>)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div aria-live="polite" className="min-h-[190px] lg:col-start-2">
            {v.ok ? (
              <div className="rise" key="ok">
                <p className="mb-3 text-ink-muted">Wear it to</p>
                <ul className="flex flex-wrap gap-2">{v.for.map((id) => <li key={id} className="flex min-h-10 items-center gap-2 rounded-control bg-lens-tint px-3.5 font-bold"><Check size={17} strokeWidth={3} aria-hidden className="text-accent" />{named(id)}</li>)}</ul>
              </div>
            ) : (
              <div className="rise" key="no">
                <p className="text-[1.08rem]">{why(on, v.apart!)}</p>
                {fix && <button type="button" onClick={() => put({ ...on, [fix.slot]: fix })} className="mt-4 flex min-h-[76px] w-full items-center gap-4 rounded-card bg-surface p-2.5 pr-4 text-left font-bold hover:bg-surface-muted"><Photo who={who} piece={fix} className="max-w-[64px] rounded-[9px]" /><span className="flex-1">Try the {small(fix.name)}</span><Undo2 size={20} aria-hidden className="text-accent" /></button>}
              </div>
            )}
          </div>
        </div>
      </section>

      <h2 className={H2}>Five days, {list.length} pieces</h2>
      <ul className="no-bar -mx-5 flex snap-x gap-3 overflow-x-auto scroll-px-5 px-5 lg:mx-0 lg:grid lg:grid-cols-5 lg:px-0">
        {g.week.map(([day, what, ids]) => (
          <li key={day} className="w-[44vw] max-w-[210px] shrink-0 snap-start lg:w-auto">
            <button type="button" onClick={() => { put(wear(who, ids)); builder.current?.scrollIntoView({ behavior: "smooth" }); }} className="block w-full overflow-hidden rounded-card bg-surface text-left hover:bg-surface-muted">
              <span className="grid aspect-square grid-cols-2 gap-px bg-[#E8E6E1]">{worn(wear(who, ids)).map((p, i, a) => <Photo key={p.id} who={who} piece={p} className={a.length === 3 && !i ? "col-span-2 !aspect-[2/1] !object-contain" : ""} />)}</span>
              <span className="block p-3.5"><span className="block font-display text-[1.35rem] font-bold uppercase leading-none">{day}</span><span className="mt-1 block text-[0.95rem] text-ink-muted">{what}</span></span>
            </button>
          </li>
        ))}
      </ul>
      <h3 className="mb-3 mt-7 text-[1.35rem]">Buy them in this order</h3>
      <ol className="grid gap-2 sm:grid-cols-2">
        {list.map(([p, n], i) => (
          <li key={p.id} className="flex items-center gap-4 rounded-card bg-surface p-2.5 pr-4">
            <Photo who={who} piece={p} className="max-w-[60px] rounded-[9px]" />
            <span className="flex-1 font-semibold">{i + 1}. {p.name}</span><span className="tnum text-[0.95rem] text-ink-muted">{n === 1 ? "1 day" : `${n} days`}</span>
          </li>
        ))}
      </ol>

      <Fit who={who} />

      <h2 className={H2}>Colors that get along</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {GUIDE.colors.map((c) => (
          <li key={c.name} className="overflow-hidden rounded-card bg-surface">
            <span aria-hidden className="flex h-24">{c.hex.map((h, i) => <span key={h} style={{ background: h }} className={i === 0 ? "w-1/2" : i === 1 ? "w-[32%]" : "w-[18%]"} />)}</span>
            <span className="block p-4"><span className="mb-1 block font-bold">{c.name}</span><span className="block text-ink-muted">{c.say}</span></span>
          </li>
        ))}
      </ul>

      <h2 className={H2}>Small things people notice</h2>
      <ul className="grid gap-3 lg:grid-cols-2">{g.details.map(([h, t]) => <li key={h} className="rounded-card bg-surface p-5"><p className="mb-1 font-bold">{h}</p><p className="text-ink-muted">{t}</p></li>)}</ul>

      <h2 className={H2}>Eight days that matter</h2>
      <ul className="no-bar -mx-5 flex snap-x gap-3 overflow-x-auto scroll-px-5 px-5 lg:mx-0 lg:grid lg:grid-cols-4 lg:px-0">
        {DRESS.occasions.map((o) => {
          const k = who === "men" ? MAN[o.id] : MAN[o.id] === "a" ? "b" : "a";
          return (
            <li key={o.id} className="w-[62vw] max-w-[260px] shrink-0 snap-start lg:w-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(`/dress/${o.id}-${k}.webp`)} alt={`${o.name}: ${o[k].join(", ").toLowerCase()}`} loading="lazy" className="aspect-[4/5] w-full rounded-card object-cover" />
              <p className="mt-2.5 font-bold">{o.name}</p><p className="text-[0.95rem] text-ink-muted">{o[k][0]}</p>
            </li>
          );
        })}
      </ul>
      <p className="mt-10 text-[0.85rem] text-ink-muted">Pictures are made with AI. Wear from either side: the pieces do not check. Dress codes differ by company. When in doubt, ask.</p>
    </>
  );
}

const plural = (p: Piece) => p.slot === "shoes" || /jeans|chinos|trousers$/.test(p.name);
/** Why the outfit pulls apart, in one or two short lines. */
function why(o: Outfit, [a, b]: [Piece, Piece]) {
  if (a.with) return "The jacket of a suit looks lost without its trousers. Wear the two together, or change the jacket.";
  if (a === b) return `The ${small(a.name)} ${plural(a) ? "ask" : "asks"} for a jacket.`;
  return `The ${small(a.name)} ${plural(a) ? "are" : "is"} going to a client. The ${small(b.name)} ${plural(b) ? "are" : "is"} going to the weekend.`;
}

function Fit({ who }: { who: Who }) {
  const [i, setI] = useState(0);
  const f = GUIDE[who].fit;
  return (
    <>
      <h2 className={H2}>The fit</h2>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,min(440px,50vh))_1fr] lg:gap-8">
        <div className="relative overflow-hidden rounded-card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset(`/dress/fit-${who}.webp`)} alt="Somebody standing in clothes that fit" loading="lazy" className="aspect-[4/5] w-full object-cover" />
          {f.map((p, j) => (
            <button key={p.name} type="button" aria-label={`Show ${p.name.toLowerCase()}`} aria-pressed={i === j} onClick={() => setI(j)} style={{ left: `${p.x}%`, top: `${p.y}%` }} className="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center">
              <span aria-hidden className={`block rounded-full border-[3px] transition-all ${i === j ? "size-8 border-accent bg-accent/30" : "size-5 border-white bg-night/50"}`} />
            </button>
          ))}
        </div>
        <div>
          <div role="group" aria-label="Where to look" className="mb-5 flex flex-wrap gap-2">{f.map((p, j) => <button key={p.name} type="button" aria-pressed={i === j} onClick={() => setI(j)} className={chip(i === j)}>{p.name}</button>)}</div>
          <div key={i} aria-live="polite" className="rise min-h-[220px]">
            <p className="font-display text-[2rem] font-bold leading-[1.02] lg:text-[2.6rem]">{f[i].right}</p>
            <p className="mt-4 text-[1.05rem]">{f[i].off}</p>
            <p className={`mt-4 inline-flex min-h-11 items-center gap-2.5 rounded-control px-4 font-bold ${f[i].tailor ? "bg-lens-tint" : "bg-surface-muted"}`}><Scissors size={18} aria-hidden className={f[i].tailor ? "text-accent" : "text-ink-muted"} />{f[i].tailor ? "A tailor can fix it" : "Hard to fix. Get it right in the shop"}</p>
          </div>
        </div>
      </div>
    </>
  );
}
