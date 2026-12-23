"use client";
/** Dress Sharp: pick the occasion, move the dial, and see the same person dressed too little, just right and too much. */
import { useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, Copy, Play } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { Film, type FilmData } from "@/components/watch/Film";
import { asset } from "@/lib/base";
import { DIAL, DRESS, type Look } from "@/lib/dress/data";
import { markWatched, saveDress, useKey } from "@/lib/lesson/state";
import { useLens } from "@/lib/store";
import { ReadTheRoom } from "./ReadTheRoom";

const pic = (o: string, k: string) => asset(`/dress/${o}-${k}.webp`);
const src = { img: (k: string) => asset(`/watch/img/${k}.webp`) };
const chip = (on: boolean) => `min-h-12 shrink-0 rounded-control px-4 text-[0.95rem] font-bold transition-colors ${on ? "bg-ink text-bg" : "bg-surface-muted hover:bg-line"}`;

export function DressView({ film }: { film: FilmData }) {
  const [at, setAt] = useState(0);
  const [look, setLook] = useState<Look>("a");
  const [playing, setPlaying] = useState(false);
  const [game, setGame] = useState(false);
  const [copied, setCopied] = useState(false);
  const best = useKey<number>("bp_dress", 0) ?? 0;
  const lens = useLens();
  const o = DRESS.occasions[at];
  const off = look === "a" ? null : o[look];
  const choose = (i: number) => { setAt(i); setLook("a"); setCopied(false); };
  return (
    <>
      <h1 className="mb-5 text-[3.4rem] leading-[0.9] lg:mb-4 lg:text-[4rem]">Dress sharp</h1>
      <div role="group" aria-label="Occasion" className="no-bar -mx-5 mb-4 flex gap-2 overflow-x-auto scroll-px-5 px-5 lg:mx-0 lg:gap-1.5 lg:px-0 lg:[&>button]:px-3">
        {DRESS.occasions.map((x, i) => <button key={x.id} type="button" aria-pressed={i === at} onClick={(e) => { choose(i); e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); }} className={chip(i === at)}>{x.name}</button>)}
      </div>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,min(440px,46vh))_1fr] lg:gap-8">
        <div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-card bg-surface">
            {DIAL.map(([k, name]) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={o.id + k} src={pic(o.id, k)} alt={k === look ? `${o.name}, ${name.toLowerCase()}` : ""} aria-hidden={k !== look} className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${k === look ? "opacity-100" : "opacity-0"}`} />
            ))}
          </div>
          <div role="group" aria-label="How dressed" className="mt-2 grid grid-cols-3 gap-1 rounded-control bg-surface p-1">
            {DIAL.map(([k, name]) => <button key={k} type="button" aria-pressed={k === look} onClick={() => setLook(k)} className={`min-h-12 rounded-[9px] text-[0.95rem] font-bold transition-colors ${k !== look ? "hover:bg-surface-muted" : k === "a" ? "bg-accent text-accent-ink" : "bg-ink text-bg"}`}>{name}</button>)}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {off ? (
            <div key={o.id + look} aria-live="polite" className="rise">
              <p className="font-display text-[2.1rem] font-bold leading-[1.02] lg:text-[2.9rem]">{off.say}</p>
              <p className="mt-4 rounded-card bg-lens-tint p-5 text-[1.05rem] font-semibold">{off.fix}</p>
            </div>
          ) : (
            <div key={o.id} aria-live="polite" className="rise">
              <h2 className="text-[2.1rem] leading-[1.02] lg:text-[2.9rem]">{o.rule}</h2>
              <Wear items={o.a} />
              <div className="mt-5 flex gap-4 rounded-card bg-surface p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pic(o.id, "b")} alt={`${o.name}, another way to get it right`} loading="lazy" className="aspect-[4/5] w-[42%] max-w-[210px] rounded-[10px] object-cover" />
                <div className="self-center"><p className="font-display text-[1.35rem] font-bold uppercase leading-none">Or this</p><Wear items={o.b} small /></div>
              </div>
            </div>
          )}
          <button type="button" onClick={() => navigator.clipboard?.writeText(o.ask).then(() => setCopied(true), () => {})} className="flex min-h-14 items-center gap-3 rounded-card bg-surface p-4 text-left hover:bg-surface-muted">
            <span className="flex-1"><span className="block text-[0.88rem] text-ink-muted">Not sure? Ask the day before</span><span className="block font-semibold">“{o.ask}”</span></span>
            {copied ? <Check size={20} className="text-accent" aria-label="Copied" /> : <Copy size={20} className="text-ink-muted" aria-label="Copy" />}
          </button>
        </div>
      </section>

      <section aria-label="The styling guide" className="mt-10">
        <h2 className="text-[2.3rem] lg:text-[3rem]">The styling guide</h2>
        <p className="mb-4 mt-1 font-semibold">What to buy, what goes with what, and how it should fit.</p>
        <div className="grid grid-cols-2 gap-3">
          {([["men", "Men", "client-a"], ["women", "Women", "client-b"]] as const).map(([w, name, img]) => (
            <Link key={w} href={`/dress/guide/${w}`} className="group relative isolate flex min-h-[250px] items-end justify-between overflow-hidden rounded-card bg-surface p-4 lg:min-h-[320px] lg:p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(`/dress/${img}.webp`)} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-105" />
              <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/20 to-transparent" />
              <span className="font-display text-[2rem] font-bold uppercase leading-none">{name}</span><ChevronRight size={24} aria-hidden />
            </Link>
          ))}
        </div>
      </section>

      <section className="relative isolate mt-10 flex min-h-[300px] flex-col justify-end overflow-hidden rounded-card bg-surface p-5 lg:p-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pic("client", "room")} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_35%]" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/60 to-night/10" />
        <h2 className="text-[2.3rem] lg:text-[3rem]">Read the room</h2>
        <p className="mb-4 mt-1 font-semibold">You see the room. You pick the clothes.{best > 0 && ` Your best: ${best} of ${DRESS.occasions.length}.`}</p>
        <button type="button" onClick={() => setGame(true)} className={buttonClass("primary", "min-h-14 w-full sm:w-auto sm:self-start sm:px-10")}>Start</button>
      </section>

      <h2 className="mb-4 mt-12 text-[1.9rem]">Now adjust it</h2>
      <div className="grid gap-3 lg:grid-cols-2">{DRESS.adjust.map((d) => <Adjust key={d.id} name={d.name} items={d.items} />)}</div>

      <h2 className="mb-4 mt-12 text-[1.9rem]">Keep what is yours</h2>
      <ul className="grid gap-3 lg:grid-cols-2">{DRESS.own.map(([h, t]) => <li key={h} className="rounded-card bg-surface p-5"><p className="mb-1 font-bold">{h}</p><p className="text-ink-muted">{t}</p></li>)}</ul>

      <Mirror />

      <div className="mt-12 grid gap-3 lg:grid-cols-2">
        <button type="button" onClick={() => setPlaying(true)} className="group relative isolate flex min-h-[240px] items-end justify-between gap-4 overflow-hidden rounded-card bg-surface p-5 text-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src.img("10a")} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_45%] transition-transform duration-500 group-hover:scale-105" />
          <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/50 to-transparent" />
          <span><span className="block font-display text-[1.9rem] font-bold uppercase leading-[0.95]">The film</span><span className="font-semibold">{film.line}</span></span>
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-ink text-bg"><Play size={24} fill="currentColor" className="ml-0.5" aria-hidden /></span>
        </button>
        {lens && (
          <Link href={`/lesson/${lens}-L0-0.7`} className="flex min-h-[120px] items-center justify-between gap-4 rounded-card bg-surface p-5 hover:bg-surface-muted">
            <span><span className="block font-display text-[1.9rem] font-bold uppercase leading-[0.95]">Look the part</span><span className="mt-1 block text-ink-muted">The lesson: handshake, eye contact and personal space</span></span>
            <ChevronRight size={20} aria-hidden className="shrink-0 text-ink-muted" />
          </Link>
        )}
      </div>
      <p className="mt-8 text-[0.85rem] text-ink-muted">Pictures are made with AI. Dress codes differ by company. When in doubt, ask.</p>

      {game && <ReadTheRoom onClose={() => setGame(false)} onDone={saveDress} />}
      {playing && <Film film={film} src={{ ...src, audio: (id) => `${asset(`/watch/${id}.mp3`)}?${film.dur}` }} back="Dress sharp" onClose={() => setPlaying(false)} onSeen={() => markWatched(film.id)} />}
    </>
  );
}

function Wear({ items, small }: { items: string[]; small?: boolean }) {
  return <ul className={small ? "mt-2 space-y-1.5 text-[0.95rem] leading-snug" : "mt-4 space-y-2 text-[1.08rem] font-semibold"}>{items.map((x) => <li key={x} className="flex gap-2.5"><Check size={small ? 16 : 20} strokeWidth={3} aria-hidden className="mt-[0.2em] shrink-0 text-accent" />{x}</li>)}</ul>;
}

function Adjust({ name, items }: { name: string; items: [string, string][] }) {
  const [i, setI] = useState(0);
  return (
    <div className="rounded-card bg-surface p-5">
      <h3 className="mb-3 text-[1.35rem]">{name}</h3>
      <div role="group" aria-label={name} className="mb-4 flex flex-wrap gap-2">{items.map(([k], j) => <button key={k} type="button" aria-pressed={i === j} onClick={() => setI(j)} className={chip(i === j)}>{k}</button>)}</div>
      <p key={i} aria-live="polite" className="rise min-h-[4.7em] text-[1.05rem]">{items[i][1]}</p>
    </div>
  );
}

/** Two minutes at the mirror. Ticks live only while the screen is open. */
function Mirror() {
  const [on, setOn] = useState<number[]>([]);
  const all = on.length === DRESS.mirror.length;
  return (
    <>
      <h2 className="mb-4 mt-12 text-[1.9rem]">The mirror check</h2>
      <ul className="grid gap-2 lg:grid-cols-2">
        {DRESS.mirror.map((x, i) => {
          const yes = on.includes(i);
          return (
            <li key={x}><button type="button" role="checkbox" aria-checked={yes} onClick={() => setOn(yes ? on.filter((n) => n !== i) : [...on, i])} className={`flex min-h-14 w-full items-center gap-3 rounded-card p-4 text-left font-semibold transition-colors ${yes ? "bg-lens-tint" : "bg-surface hover:bg-surface-muted"}`}>
              <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-[8px] ${yes ? "bg-accent text-accent-ink" : "bg-surface-muted"}`}>{yes && <Check size={18} strokeWidth={3} />}</span>{x}
            </button></li>
          );
        })}
      </ul>
      <p role="status" className="mt-3 min-h-[1.6em] font-semibold text-accent">{all ? "Good. Now forget the clothes and go do the work." : ""}</p>
    </>
  );
}
