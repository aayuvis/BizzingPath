"use client";
/**
 * One audio film: a recorded track, and pictures, charts and words drawn in time with it.
 * Every beat carries its own start, so scrubbing and speed never lose the sync. No text lives here.
 */
import { count } from "@/lib/count";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Pause, Play, RotateCcw, RotateCw, X } from "lucide-react";
import { Graphic, type Gfx } from "./Graphic";
import { Weather, type Sky } from "./Weather";
import { Ask } from "./Ask";
import { Share } from "./Share";
import { shotsOf, Stage, type Heads } from "./Stage";

export interface Beat { s: number; d: number; v: string; t: string; i: string | null; g: Gfx | null; /** the shot from here on: look, camera move, paper colour */ c?: string }
/** What the list of films knows about one; the beats come in the film's own file, when it is opened. */
export interface FilmInfo { id: string; n: number; title: string; line: string; level: string; chapter: string; poster?: string; dur: number; clip?: boolean; asks?: boolean }
/** "What would you say?": the film waits at `s` for a pick. Each option is [the line, how it is read here]. */
export interface Question { s: number; q: string; opts: [string, string][]; ans: number }
export interface FilmData extends FilmInfo { focus?: Record<string, string>; fx?: Record<string, Sky>; sources?: string[]; note?: string; ask?: Question; beats: Beat[] }
type Src = { audio: (id: string) => string; whole?: (id: string) => Promise<string>; img: (key: string) => string; map?: (key: string) => string };

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const RATES = [1, 1.25, 1.5];
/** Screens that already say the narrator's words, large. */
const SAYS_IT = new Set(["say", "title", "law"]);

export function Film({ film, next, src, back = "All films", lesson, onClose, onNext, onSeen }: { film: FilmData; lesson?: { href: string; title: string }; next?: FilmInfo; src: Src; back?: string; onClose: () => void; onNext?: () => void; onSeen?: () => void }) {
  const el = useRef<HTMLAudioElement>(null);
  useEffect(() => count(["open", `v:${film.id}`]), [film.id]);
  const [t, setT] = useState(0);
  const [on, setOn] = useState(false);
  const [rate, setRate] = useState(1);
  const [ended, setEnded] = useState(false);
  const [asking, setAsking] = useState(false);
  const asked = useRef(false);
  const [track] = useState(() => src.audio(film.id));

  useEffect(() => {
    let raf = 0;
    let was = 0;
    let clock = performance.now();
    let away = false;
    const left = () => { away = true; };
    document.addEventListener("visibilitychange", left);
    const tick = () => {
      if (el.current) {
        const now = el.current.currentTime;
        const spent = (performance.now() - clock) / 1000; // a slow phone can freeze for a second: that is playing, not a jump
        // Only when it plays into the moment: not on a jump, and never while the screen is off (someone is listening in the car).
        if (film.ask && !asked.current && was < film.ask.s && now >= film.ask.s && !away && now - was < spent + 0.6) {
          asked.current = true;
          el.current.pause();
          setAsking(true);
        }
        was = now;
        clock = performance.now();
        away = false;
        setT(now);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", left); };
  }, [film]);
  useEffect(() => {
    el.current?.play().catch(() => {}); // the tap that opened it usually allows this; if not, the play button is there
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: film.title, artist: "Uprooters Club" });
  }, [film]);

  const toggle = useCallback(() => {
    const a = el.current!;
    setAsking(false);
    if (a.paused) void a.play().catch(() => {});
    else a.pause();
  }, []);
  const seek = useCallback((to: number) => {
    const a = el.current!;
    const at = Math.min(film.dur - 0.1, Math.max(0, to));
    setEnded(false);
    setAsking(false);
    if (at < 1 || !src.whole || track.startsWith("blob:") || a.src.startsWith("blob:")) { a.currentTime = at; return; }
    // Not every host lets a track be entered in the middle: take it whole, then jump.
    void src.whole(film.id).then((url) => {
      if (el.current !== a) return;
      const go = !a.paused;
      const speed = a.playbackRate;
      a.src = url;
      a.playbackRate = speed;
      a.currentTime = at;
      if (go) void a.play().catch(() => {});
    }).catch(() => { a.currentTime = at; });
  }, [film, src, track]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === " " && !(e.target as HTMLElement).closest("button")) { e.preventDefault(); toggle(); }
      else if (e.key === "ArrowRight") seek(el.current!.currentTime + 10);
      else if (e.key === "ArrowLeft") seek(el.current!.currentTime - 10);
      else if (e.key === "Escape") onClose();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [toggle, seek, onClose]);

  const found = film.beats.findIndex((b, i) => t < (film.beats[i + 1]?.s ?? Infinity) - 0.12);
  const at = found < 0 ? film.beats.length - 1 : found;
  const b = film.beats[at];
  const g = bare(film, at, t) ? null : b.g;
  const pics = [...new Set(film.beats.map((x) => x.i).filter((x): x is string => !!x))];
  const dim = !!g && !["say", "place"].includes(g.k);
  // A staged film moves (Stage); without its maps, or on a device that can't draw it, the still pictures do.
  const shots = useMemo(() => (film.beats[0].c ? shotsOf(film.beats, film.dur) : null), [film]);
  const [heads, setHeads] = useState<Heads | null>(null);
  const [flat, setFlat] = useState(false);
  const fail = useCallback(() => setFlat(true), []);
  const mapOf = src.map;
  useEffect(() => {
    if (shots && mapOf) fetch(mapOf("heads.json")).then((r) => r.json()).then(setHeads).catch(fail);
  }, [shots, mapOf, fail]);
  const staged = !!shots && !!mapOf && !flat;

  return (
    <div role="dialog" aria-modal="true" aria-label={film.title} className="fixed inset-0 z-50 overflow-hidden bg-night text-ink">
      <audio ref={el} src={track} preload="auto" onPlay={() => { setOn(true); setEnded(false); }} onPause={() => setOn(false)} onEnded={() => { setEnded(true); onSeen?.(); }} />
      {staged && heads && <Stage shots={shots} t={t} dim={dim} img={src.img} map={mapOf} world={mapOf("world.webp")} heads={heads} onFail={fail} />}
      {!staged && pics.map((p, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={p} src={src.img(p)} alt="" style={{ objectPosition: film.focus?.[p] }} className={`film-pan absolute inset-0 h-full w-full object-cover object-[50%_12%] transition-[opacity,filter] duration-1000 ${i % 2 ? "film-pan-b" : ""} ${p === b.i ? (dim ? "opacity-25 blur-[3px]" : "opacity-100") : "opacity-0"}`} />
      ))}
      {!staged && b.i && film.fx?.[b.i] && !dim && <Weather key={b.i} sky={film.fx[b.i]} />}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-night via-night/45 via-45% to-night/30" />

      <button type="button" onClick={toggle} aria-label={on ? "Pause" : "Play"} className="absolute inset-0 z-10 cursor-default focus-visible:outline-none" tabIndex={-1} />

      {asking && film.ask && <Ask ask={film.ask} onGo={toggle} />}
      {!ended && !asking && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[158px] top-[68px] z-10 mx-auto flex max-w-[1040px] flex-col px-5 lg:px-10">
          <div className="flex min-h-0 flex-1 flex-col justify-center">{g && <Graphic key={`${at > 0 && same(film.beats[at - 1].g, g) ? firstOf(film, at) : at}`} g={g} film={film} text={b.t} p={Math.min(1, Math.max(0, (t - b.s) / b.d))} />}</div>
          {!(g && SAYS_IT.has(g.k)) && <Caption key={at} text={b.t} p={(t - b.s) / b.d} />}
        </div>
      )}
      {ended && (
        <div className="absolute inset-0 z-20 mx-auto flex max-w-[1040px] flex-col justify-center px-5 lg:px-10">
          <p className="rise mb-8 max-w-[18ch] font-display text-[2.8rem] font-bold leading-[0.98] lg:text-[4.4rem]">{film.line}</p>
          <p className="-mt-3 mb-8 text-[1.15rem]">Continue learning more at <b className="whitespace-nowrap text-accent">uprootersclub.com</b></p>
          {film.note && <p className="-mt-3 mb-8 max-w-[52ch] text-[1.05rem] text-ink-muted">{film.note}</p>}
          {film.sources && <div className="-mt-3 mb-8 max-w-[60ch] text-[0.95rem] leading-snug text-ink-muted"><p className="mb-1 font-bold text-ink">The research</p>{film.sources.map((s) => <p key={s} className="mb-1">{s}</p>)}</div>}
          <div className="flex flex-wrap gap-3">
            {next && <button type="button" onClick={onNext} className="inline-flex min-h-14 items-center gap-3 rounded-control bg-accent px-6 text-left font-bold text-accent-ink"><Play size={20} fill="currentColor" aria-hidden />{next.title}</button>}
            {lesson && <Link href={lesson.href} className="inline-flex min-h-14 items-center rounded-control bg-surface-muted px-6 font-bold">Lesson: {lesson.title}</Link>}
            <button type="button" onClick={() => { seek(0); toggle(); }} className="min-h-14 rounded-control bg-surface-muted px-6 font-bold">Play again</button>
            {film.clip && <Share film={film} />}
            <button type="button" onClick={onClose} className="min-h-14 rounded-control bg-surface-muted px-6 font-bold">{back}</button>
          </div>
        </div>
      )}

      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between p-3 pt-[max(env(safe-area-inset-top),12px)] lg:p-5">
        <button type="button" onClick={onClose} aria-label="Close" className="grid size-12 place-items-center rounded-full bg-night/50"><X size={24} aria-hidden /></button>
        <button type="button" aria-label={`Speed ${rate} times`} onClick={() => { const r = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; setRate(r); el.current!.playbackRate = r; }} className="stat min-h-12 min-w-14 rounded-full bg-night/50 px-4 text-[1.2rem]">{rate}×</button>
      </header>
      <footer className="absolute inset-x-0 bottom-0 z-20 mx-auto max-w-[1040px] px-5 pb-[max(env(safe-area-inset-bottom),16px)] lg:px-10">
        {/* onInput, not onChange: letting go fires a second event, and by then the clock has put the bar back */}
        <input type="range" min={0} max={film.dur} step={0.1} value={t} onInput={(e) => seek(Number(e.currentTarget.value))} onChange={() => {}} aria-label="Position" aria-valuetext={clock(t)} className="film-bar mb-1 w-full" style={{ ["--at" as string]: `${(t / film.dur) * 100}%` }} />
        <div className="grid grid-cols-[1fr_auto_1fr] items-center">
          <span className="tnum text-[0.85rem] text-ink-muted">{clock(t)}</span>
          <span className="flex items-center gap-4">
            <button type="button" onClick={() => seek(t - 10)} aria-label="Back 10 seconds" className="grid size-12 place-items-center rounded-full"><RotateCcw size={24} aria-hidden /></button>
            <button type="button" onClick={toggle} aria-label={on ? "Pause" : "Play"} className="grid size-[68px] place-items-center rounded-full bg-ink text-bg">{on ? <Pause size={30} fill="currentColor" aria-hidden /> : <Play size={30} fill="currentColor" className="ml-1" aria-hidden />}</button>
            <button type="button" onClick={() => seek(t + 10)} aria-label="Forward 10 seconds" className="grid size-12 place-items-center rounded-full"><RotateCw size={24} aria-hidden /></button>
          </span>
          <span className="tnum text-right text-[0.85rem] text-ink-muted">{clock(film.dur)}</span>
        </div>
      </footer>
    </div>
  );
}

/** The same picture, one step further: it carries on instead of starting over. */
/** In a staged film a new picture is seen before its card covers it; and when the line is long, again once the two sides are read. */
const CARD_IN = 2.2, CARD_READ = 7;
function bare(film: FilmData, at: number, t: number) {
  const b = film.beats[at];
  if (!b.c || !b.g || !["split", "list", "chain", "lines", "big", "test"].includes(b.g.k) || film.beats[at - 1]?.i === b.i) return false;
  const into = t - b.s, start = Math.min(CARD_IN, b.d * 0.4);
  return into < start || (b.g.k === "split" && b.d > start + CARD_READ + 2 && into > start + CARD_READ);
}

const same = (a: Gfx | null, b: Gfx | null) => !!a && !!b && a.k === b.k && a.h === b.h && a.k !== "say" && a.k !== "split" && a.k !== "big";
function firstOf(film: FilmData, at: number) {
  let i = at;
  while (i > 0 && same(film.beats[i - 1].g, film.beats[i].g)) i--;
  return i;
}

/** The words being said, a short phrase at a time, each lit as it is spoken. */
function Caption({ text, p }: { text: string; p: number }) {
  const words = text.split(" ");
  const total = text.length;
  const parts: { from: number; to: number; words: { w: string; at: number }[] }[] = [];
  let at = 0;
  for (const w of words) {
    const last = parts.at(-1);
    const full = last && (last.words.reduce((n, x) => n + x.w.length + 1, 0) + w.length > 62 || (/[.?!]$/.test(last.words.at(-1)!.w) && last.words.length > 2));
    if (!last || full) parts.push({ from: at, to: at, words: [] });
    parts.at(-1)!.words.push({ w, at });
    at += (w.length + 1) / total;
    parts.at(-1)!.to = at;
  }
  const cur = parts.findIndex((x) => p < x.to);
  const now = parts[cur < 0 ? parts.length - 1 : cur];
  return (
    <p className="min-h-[7.2rem] max-w-[34ch] pt-4 text-[1.45rem] font-bold leading-[1.22] lg:min-h-[6rem] lg:text-[1.9rem]">
      {now.words.map((x, i) => <span key={i} className={`transition-colors duration-150 ${p >= x.at ? "text-ink" : "text-ink/40"}`}>{x.w} </span>)}
    </p>
  );
}
