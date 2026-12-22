"use client";
/** The map: tap where you work, see what work feels like there. Then how business runs everywhere. */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { BASICS, REGIONS, SOURCES, type Region } from "@/lib/usa";
import map from "@/lib/usa-map.json";

const SHAPES = map.regions as Record<string, string>;
/** Neighbours get different strengths of the same grey, so each region reads as its own piece. */
const SHADE = [0.62, 0.4, 0.52, 0.34, 0.56, 0.5, 0.42, 0.56, 0.36, 0.62, 0.44, 0.5];

/** City names, top to bottom, never on top of each other. */
function labels(r: Region) {
  let last = -99;
  return [...r.cities].sort((a, b) => a[2] - b[2]).map(([c, x, y]) => ({ c, x, y: (last = Math.max(y + 8, last + 25)) }));
}

export function UsaView() {
  const [id, setId] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const region = REGIONS.find((r) => r.id === id);
  // A link can open one region (?region=texas), once.
  useEffect(() => {
    const want = new URLSearchParams(location.search).get("region");
    if (want && REGIONS.some((r) => r.id === want)) queueMicrotask(() => setId(want));
  }, []);
  const pick = (next: string) => {
    setId(next);
    document.getElementById(`chip-${next}`)?.scrollIntoView({ block: "nearest", inline: "center" });
    // on a phone the answer is below the map
    requestAnimationFrame(() => panel.current && panel.current.getBoundingClientRect().top > innerHeight * 0.6 && panel.current.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  return (
    <>
      <section aria-label="Where do you work?" className="lg:grid lg:grid-cols-[1.25fr_1fr] lg:items-start lg:gap-8">
        <div className="lg:sticky lg:top-6">
          <h2 className="mb-3 text-[1.7rem]">Where do you work?</h2>
          {/* The chips below do the same by keyboard, and the small regions are easier there. */}
          <svg viewBox={map.view} aria-hidden className="-mx-2 w-[calc(100%+1rem)] lg:mx-0 lg:w-full">
            <path d={map.rest} className="fill-surface" />
            {REGIONS.map((r, i) => (
              <path key={r.id} d={SHAPES[r.id]} data-region={r.id} onClick={() => pick(r.id)} strokeWidth={3} strokeLinejoin="round"
                style={{ fillOpacity: r.id === id ? 1 : SHADE[i % SHADE.length] }} className={`cursor-pointer stroke-bg transition-all ${r.id === id ? "fill-accent" : "fill-ink-muted hover:fill-accent"}`} />
            ))}
            <path d={map.lines} fill="none" strokeWidth={0.8} className="pointer-events-none stroke-bg opacity-70" />
            {REGIONS.flatMap((r) => r.cities.map(([c, x, y]) => <circle key={c} cx={x} cy={y} r={r.id === id ? 8 : 5} strokeWidth={r.id === id ? 3 : 0} className={`pointer-events-none stroke-accent ${r.id === id ? "fill-night" : "fill-ink"}`} />))}
            {region && labels(region).map(({ c, x, y }) => <text key={c} x={x > 860 ? x - 16 : x + 14} y={y} textAnchor={x > 860 ? "end" : "start"} strokeWidth={7} paintOrder="stroke" strokeLinejoin="round" className="pointer-events-none hidden fill-ink stroke-night font-display text-[24px] font-bold lg:block">{c}</text>)}
          </svg>
          <ul className="no-bar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0">
            {REGIONS.map((r) => (
              <li key={r.id} id={`chip-${r.id}`} className="shrink-0">
                <button type="button" aria-pressed={r.id === id} onClick={() => pick(r.id)} className={`min-h-11 rounded-control px-3.5 text-[0.92rem] font-semibold ${r.id === id ? "bg-accent text-accent-ink" : "bg-surface-muted hover:bg-line"}`}>{r.name}</button>
              </li>
            ))}
          </ul>
        </div>
        <div ref={panel} aria-live="polite" className="mt-6 scroll-mt-4 lg:mt-0">
          {region ? <Panel key={region.id} r={region} /> : <p className="rounded-card bg-surface p-5 text-ink-muted lg:p-7">Tap the map. You’ll see what work is like there, what to avoid, and how to fit in.</p>}
        </div>
      </section>

      <section aria-labelledby="basics" className="mt-12">
        <h2 id="basics" className="mb-4 text-[2rem] lg:text-[2.4rem]">How business works here</h2>
        <ul className="grid gap-3 lg:grid-cols-2">
          {BASICS.map((b) => (
            <li key={b.title}>
              <details className="group rounded-card bg-surface p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[1.45rem] font-bold uppercase leading-[1.02] [&::-webkit-details-marker]:hidden">{b.title}<span aria-hidden className="text-accent transition-transform group-open:rotate-45">+</span></summary>
                <p className="mt-3 text-[1.02rem] leading-relaxed">{b.body}</p>
                <p className="mt-3 text-[1.02rem]"><b className="text-accent">Do this. </b>{b.doThis}</p>
              </details>
            </li>
          ))}
        </ul>
        <Link href="/notes#a-different-market" className={buttonClass("secondary", "mt-4 w-full lg:w-auto")}>The founder on this: it isn’t the market you left</Link>
      </section>

      <details className="mt-10 text-[0.9rem] text-ink-muted">
        <summary className="min-h-11 cursor-pointer py-3 font-semibold">Where this comes from</summary>
        <p className="mb-3">This is what’s common in a place, not a rule about any person. The numbers and studies are below. The rest is our own advice.</p>
        <ul className="space-y-2">
          {SOURCES.map((s) => <li key={s.url}>{s.claim}: <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{s.label}</a></li>)}
        </ul>
      </details>
    </>
  );
}

function Panel({ r }: { r: Region }) {
  return (
    <article className="rounded-card bg-surface p-5 lg:p-7">
      <h3 className="font-display text-[2.2rem] font-bold uppercase leading-[0.95]">{r.name}</h3>
      <p className="mt-2 text-[1.1rem] font-semibold text-accent">{r.feel}</p>
      <p className="mt-2 text-[0.98rem] text-ink-muted">{r.work}</p>
      <Lines title="What to expect" items={r.expect} />
      <Lines title="How to fit in" items={r.fitIn} icon="do" />
      <Lines title="What to avoid" items={r.avoid} icon="avoid" />
      <div className="mt-6 rounded-control bg-surface-muted p-4">
        <p className="tag mb-1.5">You’ll hear</p>
        <p className="text-[1.15rem] font-semibold">{r.hear.line}</p>
        <p className="mt-1 text-ink-muted">{r.hear.means}</p>
      </div>
      <h4 className="mb-2 mt-6 font-display text-[1.35rem] font-bold uppercase">City by city</h4>
      <dl className="space-y-3">
        {r.cities.map(([c, , , line]) => <div key={c}><dt className="font-semibold">{c}</dt><dd className="text-ink-muted">{line}</dd></div>)}
      </dl>
    </article>
  );
}

function Lines({ title, items, icon }: { title: string; items: string[]; icon?: "do" | "avoid" }) {
  return (
    <>
      <h4 className="mb-2 mt-6 font-display text-[1.35rem] font-bold uppercase">{title}</h4>
      <ul className="space-y-2">
        {items.map((t) => (
          <li key={t} className="flex gap-2.5 leading-snug">
            {icon === "do" ? <Check size={18} aria-hidden className="mt-0.5 shrink-0 text-accent" /> : icon === "avoid" ? <X size={18} aria-hidden className="mt-0.5 shrink-0 text-ink-muted" /> : <span aria-hidden className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-accent" />}
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
