"use client";
/** The styling guide: build an outfit, pick a style, five days from a few pieces, how it fits, colors, and the small things. */
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Scissors, Shuffle, Undo2 } from "lucide-react";
import { Dressed, Model } from "@/components/dress/Fitting";
import { asset } from "@/lib/base";
import { DRESS } from "@/lib/dress/data";
import { extraOf, GUIDE, judge, MAN, outfits, shopping, SLOTS, swap, wear, worn, type Extra, type Outfit, type Piece, type Slot, type Verdict, type Who } from "@/lib/dress/guide";

const chip = (on: boolean) => `min-h-12 shrink-0 rounded-control px-4 text-[0.95rem] font-bold transition-colors ${on ? "bg-ink text-bg" : "bg-surface-muted hover:bg-line"}`;
const small = (s: string) => s.toLowerCase().replace(/\bt-shirt/, "T-shirt");
const named = (id: string) => DRESS.occasions.find((o) => o.id === id)!.name;
const LABEL: Record<Slot, string> = { layer: "Jacket", top: "Top", bottom: "Bottom", shoes: "Shoes" };
const PIECES = "grid grid-cols-5 gap-1.5 lg:grid-cols-8";
const tile = (on: boolean, bad?: boolean) => `relative overflow-hidden rounded-[12px] ${bad ? "outline-[3px] -outline-offset-[3px] outline-[#E5484D]" : on ? "outline-[3px] -outline-offset-[3px] outline-accent" : "opacity-80 hover:opacity-100"}`;
const NONE = "grid aspect-square place-items-center bg-surface-muted text-[0.82rem] font-bold";
const H2 = "mb-4 mt-12 text-[1.9rem]";

function Photo({ who, piece, className = "" }: { who: Who; piece: Piece | Extra; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={asset(`/dress/wear/${who}-${piece.id}.webp`)} alt={piece.name} loading="lazy" className={`aspect-square w-full object-cover ${className}`} />;
}

export function GuideView({ who }: { who: Who }) {
  const g = GUIDE[who];
  const [on, setOn] = useState<Outfit>(() => wear(who, g.start));
  const [goal, setGoal] = useState<string>();
  const [tries, setTries] = useState(1);
  const [slot, setSlot] = useState<Slot | "extra">("layer");
  const [extra, setExtra] = useState<Extra>();
  const [first, setFirst] = useState(true);
  const builder = useRef<HTMLElement>(null);
  const all = useMemo(() => outfits(who), [who]);
  const list = useMemo(() => shopping(who), [who]);
  const v = judge(on);
  const fix = v.ok ? undefined : swap(who, on);
  const print = extra?.print ? worn(on).find((p) => p.print) : undefined; // the scarf and the blouse, both printed
  const put = (o: Outfit) => { setGoal(undefined); setOn(o); };
  /** Another outfit that works for the day, and not the one that is on. */
  const dress = (id: string) => {
    const fit = all.filter((o) => judge(o).for.includes(id) && worn(o).some((p) => p.id !== on[p.slot]?.id));
    setGoal(id);
    setOn(fit[(tries * 17) % fit.length]);
    setTries(tries + 1);
  };
  const pick = (slot: Slot, piece?: Piece) => {
    setFirst(false);
    // out of a dress: back into trousers
    put({ ...on, [slot]: piece, ...(slot === "top" && !piece?.whole && !on.bottom ? { bottom: g.pieces.find((p) => p.slot === "bottom") } : slot === "bottom" && on.top?.whole ? { top: g.pieces.find((p) => p.slot === "top") } : {}) });
  };
  const another = () => {
    if (goal) return dress(goal);
    setOn(all[(tries * 53) % all.length]);
    setTries(tries + 1);
  };
  /** A ready-made look, back up on the model. */
  const show = (ids: string[]) => { put(wear(who, ids)); setExtra(extraOf(who, ids)); builder.current?.scrollIntoView({ behavior: "smooth" }); };
  const from = useRef<number | null>(null);
  return (
    <>
      <Link href="/dress" className="-ml-2 mb-3 inline-flex min-h-11 items-center gap-2 rounded-control px-2 font-bold text-ink-muted hover:text-ink"><ArrowLeft size={18} aria-hidden />Dress sharp</Link>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[2.6rem] leading-[0.9] lg:text-[4rem]">The styling guide</h1>
        <nav aria-label="Whose clothes" className="grid grid-cols-2 gap-1 rounded-control bg-surface p-1">
          {(["men", "women"] as const).map((w) => <Link key={w} href={`/dress/guide/${w}`} aria-current={w === who ? "page" : undefined} className={`grid min-h-12 place-items-center rounded-[9px] px-6 font-bold ${w === who ? "bg-accent text-accent-ink" : "hover:bg-surface-muted"}`}>{w === "men" ? "Men" : "Women"}</Link>)}
        </nav>
      </div>

      {g.lookbook.length > 0 && <><Lookbook who={who} /><h2 className={H2}>Build your own</h2></>}
      <section ref={builder} aria-label="Fitting room" className="scroll-mt-4">
        <div role="group" aria-label="Dress me for" className="no-bar -mx-5 mb-3 flex gap-2 overflow-x-auto scroll-px-5 px-5 lg:mx-0 lg:gap-1.5 lg:px-0 lg:[&>button]:px-3">
          {DRESS.occasions.map((o) => <button key={o.id} type="button" aria-pressed={goal === o.id} onClick={() => dress(o.id)} className={chip(goal === o.id)}>{o.name}</button>)}
        </div>
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-6">
          <div className="overflow-hidden rounded-[26px] bg-surface">
          <div
            className="relative isolate h-[min(48dvh,560px)] touch-pan-y select-none lg:h-[min(60dvh,680px)]"
            onPointerDown={(e) => { from.current = e.clientX; }}
            onPointerUp={(e) => { if (from.current !== null && Math.abs(e.clientX - from.current) > 50) another(); from.current = null; }}
            onPointerCancel={() => { from.current = null; }}
          >
            <Model who={who} on={on} extra={extra} room={goal ?? v.for[0] ?? "first"} alt={`Wearing: ${[...worn(on), ...(extra ? [extra] : [])].map((p) => small(p.name)).join(", ")}`} />
            <button type="button" onClick={another} aria-label="Another outfit" className="absolute right-4 top-4 grid size-14 place-items-center rounded-full bg-accent text-accent-ink"><Shuffle size={24} aria-hidden /></button>
          </div>
            <div aria-live="polite" className="min-h-[104px] px-5 pb-4 pt-3.5">
              {v.ok && print ? (
                <div key="two" className="rise">
                  <h2 className="text-[2.2rem] !leading-[0.9] lg:text-[2.8rem]">Two prints, one outfit.</h2>
                  <p className="mt-2 font-semibold">The {small(extra!.name)} and the {small(print.name)} both want to be looked at.</p>
                  <button type="button" onClick={() => setExtra(undefined)} className="mt-3 min-h-14 w-full rounded-control bg-accent px-4 text-left font-bold text-accent-ink">Take the {small(extra!.name)} off</button>
                </div>
              ) : v.ok ? (
                <div key="ok" className="rise">
                  <h2 className="text-[2.2rem] !leading-[0.9] text-accent lg:text-[2.8rem]">{v.name}. It works.</h2>
                  <p className="mt-1.5 text-[0.95rem] font-semibold text-ink-muted">{v.for.map(named).join(" · ")}</p>
                </div>
              ) : (
                <div key="no" className="rise">
                  <h2 className="text-[2.2rem] !leading-[0.9] lg:text-[2.8rem]">{HEAD[v.why!]}</h2>
                  <p className="mt-2 font-semibold">{why(on, v)}</p>
                  {fix && <button type="button" onClick={() => put({ ...on, [fix.slot]: fix })} className="mt-3 flex min-h-14 w-full items-center gap-3 rounded-control bg-accent p-1.5 pr-4 text-left font-bold text-accent-ink"><Photo who={who} piece={fix} className="max-w-11 rounded-[7px]" /><span className="flex-1">Try the {small(fix.name)}</span><Undo2 size={20} aria-hidden /></button>}
                </div>
              )}
            </div>
          </div>
          <div>
            <div role="tablist" aria-label="What to change" className="mb-3 grid auto-cols-fr grid-flow-col gap-1 rounded-control bg-surface p-1 lg:hidden">
              {([...SLOTS, ...(g.extras.length ? ["extra" as const] : [])]).map((s) => <button key={s} type="button" role="tab" aria-selected={slot === s} onClick={() => setSlot(s)} className={`min-h-11 rounded-[9px] text-[0.95rem] font-bold ${slot === s ? "bg-ink text-bg" : "text-ink-muted"}`}>{s === "extra" ? "Finish" : LABEL[s]}</button>)}
            </div>
            {SLOTS.map((s) => (
              <div key={s} role="group" aria-label={LABEL[s]} className={`${slot === s ? "" : "hidden"} lg:mb-3 lg:block`}>
                <p className="mb-1.5 hidden font-bold lg:block">{LABEL[s]}</p>
                <div className={PIECES}>
                  {[...(s === "layer" ? [undefined] : []), ...g.pieces.filter((p) => p.slot === s)].map((p) => {
                    const mine = s === "bottom" && on.top?.whole ? false : on[s]?.id === p?.id;
                    const bad = mine && v.apart?.some((x) => x.id === p?.id);
                    return (
                      <button key={p?.id ?? "none"} type="button" aria-pressed={mine} aria-label={p?.name ?? "No jacket"} onClick={() => pick(s, p)} className={`${tile(mine, bad)} ${p ? "bg-[#E8E6E1]" : NONE}`}>
                        {p ? <Photo who={who} piece={p} /> : "None"}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 min-h-6 text-[0.95rem] text-ink-muted">{s === "bottom" && on.top?.whole ? "The dress does both" : on[s]?.name ?? "No jacket"}</p>
              </div>
            ))}
            {g.extras.length > 0 && <div role="group" aria-label="Finish" className={`${slot === "extra" ? "" : "hidden"} lg:mb-3 lg:block`}>
              <p className="mb-1.5 hidden font-bold lg:block">Finish</p>
              <div className={PIECES}>
                {[undefined, ...g.extras].map((x) => (
                  <button key={x?.id ?? "none"} type="button" aria-pressed={extra?.id === x?.id} aria-label={x?.name ?? "Nothing extra"} onClick={() => { setFirst(false); setExtra(x); }} className={`${tile(extra?.id === x?.id)} ${x ? "bg-[#E8E6E1]" : NONE}`}>{x ? <Photo who={who} piece={x} /> : "None"}</button>
                ))}
              </div>
              <p className="mt-1.5 min-h-6 text-[0.95rem] text-ink-muted">{extra?.name ?? "Nothing extra"}</p>
            </div>}
            <p className="mt-2 font-semibold">{first ? "Tap a piece and watch it change." : `${g.pieces.length} pieces, ${all.length.toLocaleString("en-US")} outfits that work.`}</p>
          </div>
        </div>
      </section>

      <Styles who={who} onPick={show} />

      <h2 className={H2}>Five days, {list.length} pieces</h2>
      <ul className="no-bar -mx-5 flex snap-x gap-3 overflow-x-auto scroll-px-5 px-5 lg:mx-0 lg:grid lg:grid-cols-5 lg:px-0">
        {g.week.map(([day, what, ids]) => (
          <li key={day} className="w-[44vw] max-w-[210px] shrink-0 snap-start lg:w-auto">
            <button type="button" onClick={() => show(ids)} className="block w-full overflow-hidden rounded-card bg-surface text-left hover:bg-surface-muted">
              <span className="flex h-[300px] justify-center bg-gradient-to-b from-[#8C9097] to-[#5B5F66] pt-3"><Dressed who={who} on={wear(who, ids)} alt={worn(wear(who, ids)).map((p) => small(p.name)).join(", ")} /></span>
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

/** Whole looks, one woman each: where to wear it, why it works, and the one piece to start with. */
function Lookbook({ who }: { who: Who }) {
  const row = useRef<HTMLUListElement>(null);
  const go = (d: number) => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.9, behavior: "smooth" });
  return (
    <section aria-label="The lookbook">
      <div className="mb-3 flex items-end justify-between gap-4">
        <h2 className="text-[1.9rem]">The lookbook</h2>
        <div className="hidden gap-2 lg:flex">
          <button type="button" onClick={() => go(-1)} aria-label="Earlier looks" className="grid size-12 place-items-center rounded-control bg-surface-muted hover:bg-line"><ChevronLeft size={22} aria-hidden /></button>
          <button type="button" onClick={() => go(1)} aria-label="More looks" className="grid size-12 place-items-center rounded-control bg-surface-muted hover:bg-line"><ChevronRight size={22} aria-hidden /></button>
        </div>
      </div>
      <ul ref={row} tabIndex={0} aria-label="Looks" className="no-bar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 lg:mx-0 lg:gap-4 lg:scroll-px-0 lg:px-0">
        {GUIDE[who].lookbook.map((l, i) => (
          <li key={l.id} className="flex w-[72vw] max-w-[300px] shrink-0 snap-start flex-col overflow-hidden rounded-[26px] bg-surface lg:w-[calc((100%-3rem)/4)] lg:max-w-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset(`/dress/look/${l.id}.webp`)} alt={l.name} width={768} height={1376} loading={i < 2 ? "eager" : "lazy"} className="aspect-[768/1376] w-full object-cover" />
            <div className="flex flex-1 flex-col gap-3 p-5">
              <div><h3 className="text-[2rem] !leading-[0.95]">{l.name}</h3><p className="mt-1.5 font-bold text-accent">{l.for}</p></div>
              <p className="flex-1">{l.why}</p>
              <p className="text-[0.95rem] text-ink-muted"><b className="text-ink">Start with</b> {l.start}.</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const plural = (p: Piece) => p.slot === "shoes" || /jeans|chinos|trousers$/.test(p.name);
/** Why the outfit pulls apart, in one or two short lines. */
const HEAD = { day: "Two different days.", print: "Two prints, one outfit.", color: "Three strong colors." };
function why(o: Outfit, { why: kind, apart }: Verdict) {
  const [a, b] = apart!;
  if (kind === "print") return `The ${small(a.name)} and the ${small(b.name)} both want to be looked at. Keep one.`;
  if (kind === "color") return "Two can talk to each other. Three talk over each other. Make one of them quiet.";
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

/** Five ways to dress, three looks each, on a wall of their own color. */
function Styles({ who, onPick }: { who: Who; onPick: (ids: string[]) => void }) {
  const [i, setI] = useState(0);
  const st = GUIDE[who].styles[i];
  return (
    <section aria-label="Pick your style">
      <h2 className={H2}>Pick your style</h2>
      <div role="group" aria-label="Style" className="no-bar -mx-5 mb-3 flex gap-2 overflow-x-auto scroll-px-5 px-5 lg:mx-0 lg:px-0">
        {GUIDE[who].styles.map((x, j) => <button key={x.name} type="button" aria-pressed={i === j} onClick={() => setI(j)} className={chip(i === j)}>{x.name}</button>)}
      </div>
      <div className="overflow-hidden rounded-[26px] transition-colors duration-500" style={{ background: `radial-gradient(90% 70% at 50% 30%, rgba(255,255,255,.28), transparent), ${st.bg}` }}>
        <p aria-live="polite" className="px-5 pt-5 font-display text-[1.7rem] font-bold leading-[1.02] text-white [text-shadow:0_1px_10px_rgba(0,0,0,.35)] lg:text-[2.4rem]">{st.say}</p>
        <ul key={who + i} className="rise grid grid-cols-3 gap-1 px-2 pb-3 pt-3 lg:gap-6 lg:px-8">
          {st.looks.map((ids) => {
            const on = wear(who, ids), x = extraOf(who, ids), names = [...worn(on), ...(x ? [x] : [])].map((p) => small(p.name)).join(", ");
            return (
              <li key={ids.join()}><button type="button" onClick={() => onPick(ids)} aria-label={`Try on: ${names}`} className="group flex w-full flex-col items-center gap-2">
                <span className="relative flex h-[max(300px,min(46dvh,480px))] justify-center transition-transform duration-300 group-hover:scale-[1.03]"><Dressed who={who} on={on} extra={x} alt={names} /></span>
                <span aria-hidden className="grid min-h-11 w-full max-w-[180px] place-items-center rounded-control bg-night/55 text-[0.95rem] font-bold text-white">Try it on</span>
              </button></li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
