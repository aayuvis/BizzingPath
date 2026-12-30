"use client";
/** The films' home: one big film to play now, then a row for each chapter. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Play } from "lucide-react";
import { Page } from "@/components/shell/Page";
import type { ToonInfo } from "@/lib/feed";
import { REAL_FILMS, SKILL_FILMS, TOONS, Toons, shelfOf, type LessonOf } from "./Toon";
import { Film, type FilmData, type FilmInfo } from "./Film";

type Src = { audio: (id: string) => string; whole?: (id: string) => Promise<string>; img: (key: string) => string; map?: (key: string) => string };
const slug = (c: string) => c.toLowerCase().replace(/[^a-z]+/g, "-");
const mins = (s: number) => `${Math.round(s / 60)} min`;

export function Watch({ films, toons = [], load, src, poster, seen = [], onSeen, seenToons, onToon, lesson, top, below, save }: { /** right under it */ below?: ReactNode; /** the tab's name and sections */ top?: ReactNode; /** a button beside a video's length */ save?: (v: { id: string; title: string }) => ReactNode; films: FilmInfo[]; toons?: ToonInfo[]; load: (f: FilmInfo) => Promise<FilmData>; src: Src; poster: Record<string, string>; seen?: string[]; onSeen?: (id: string) => void; seenToons?: Record<string, number>; onToon?: (id: string) => void; lesson?: LessonOf }) {
  const [toon, setToon] = useState<string>();
  const [film, setFilm] = useState<FilmData | null>(null);
  const setOpen = (i: number) => void load(films[i]).then(setFilm, () => {}); // no signal: stay on the list
  // A shared clip opens its own film (?film=…), once.
  const linked = useRef(false);
  useEffect(() => {
    if (linked.current) return;
    linked.current = true;
    const id = new URLSearchParams(location.search).get("film");
    const f = films.find((x) => x.id === id);
    if (f) void load(f).then(setFilm, () => {});
    else if (id && toons.some((x) => x.id === id)) queueMicrotask(() => setToon(id));
  }, [films, toons, load]);
  const at = Math.max(0, films.findIndex((f) => !seen.includes(f.id)));
  const lead = films[at];
  const shelves = [REAL_FILMS, SKILL_FILMS, TOONS].map((title) => ({ title, list: toons.filter((t) => shelfOf(t) === title) })).filter((s) => s.list.length > 0);
  const chapters = [...new Set(films.map((f) => f.chapter))];
  return (
    <Page>
      {top}
      <div className="-mx-5 lg:mx-0">
      <section aria-label="Watch now" className="relative flex min-h-[min(520px,66dvh)] flex-col justify-end overflow-hidden p-5 lg:min-h-[500px] lg:rounded-[28px] lg:bg-surface lg:p-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src.img(poster[lead.id])} alt="" className="film-pan absolute inset-0 h-full w-full object-cover object-[50%_18%] lg:left-auto lg:right-0 lg:w-3/5 lg:[mask-image:linear-gradient(90deg,transparent,#000_40%)]" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-bg via-bg/50 to-bg/10" />
        <div className="relative max-w-[760px]">
          <h2 className="font-display text-[4.2rem] font-bold uppercase leading-[0.88] lg:text-[6rem]">{lead.title}</h2>
          <p className="mb-6 mt-4 max-w-[32ch] text-[1.2rem] font-semibold leading-snug lg:text-[1.5rem]">{lead.line}</p>
          <button type="button" onClick={() => setOpen(at)} className="inline-flex min-h-14 items-center gap-3 rounded-control bg-accent px-7 text-[1.1rem] font-bold text-accent-ink"><Play size={22} fill="currentColor" aria-hidden />Play {lead.title}</button>
        </div>
      </section>
      {below}
      <nav aria-label="Topics" className="no-bar sticky top-0 z-10 flex gap-2 overflow-x-auto bg-bg/95 px-5 py-3 lg:px-0">
        {[...shelves.map((s) => s.title), ...chapters].map((c) => <button key={c} type="button" onClick={() => document.getElementById(slug(c))?.scrollIntoView({ behavior: "smooth" })} className="min-h-11 shrink-0 rounded-control bg-surface-muted px-4 text-[0.95rem] font-semibold">{c}</button>)}
      </nav>
      {shelves.map(({ title, list }) => <Toons key={`${title}${toon}`} title={title} toons={list} first={toon} seen={seenToons} onSeen={onToon} lesson={lesson} save={save} />)}
      {chapters.map((c) => (
        <section key={c} id={slug(c)} aria-label={c} className="scroll-mt-14 pt-7">
          <h2 className="mb-3 px-5 font-display text-[1.9rem] font-bold uppercase leading-none lg:px-0 lg:text-[2.4rem]">{c}</h2>
          <ul className="no-bar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 lg:scroll-px-0 lg:gap-5 lg:px-0">
            {films.map((f, i) => f.chapter === c && (
              <li key={f.id} className="w-[62vw] max-w-[290px] shrink-0 snap-start">
                <button type="button" onClick={() => setOpen(i)} className="group block w-full text-left">
                  <span className="relative block aspect-[2/3] overflow-hidden rounded-card bg-surface">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src.img(poster[f.id])} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_10%] transition-transform duration-500 group-hover:scale-105" />
                    <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-night via-night/40 to-transparent" />
                    <span className="absolute inset-x-4 bottom-4">
                      <span className="block font-display text-[1.75rem] font-bold uppercase leading-[0.95]">{f.title}</span>
                    </span>
                  </span>
                </button>
                <span className="tnum mt-1 flex min-h-12 items-center gap-1.5 text-[0.95rem] text-ink-muted">{seen.includes(f.id) && <Check size={16} className="text-accent" aria-label="Seen" />}<span className="flex-1">{mins(f.dur)}</span>{save?.(f)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mt-10 px-5 text-[0.85rem] text-ink-muted lg:px-0">Pictures and voices are made with AI. Scenes from history are dramatized, and the people in the stories are made up. The people in {REAL_FILMS} were real: their stories come from public records, and their faces are illustrations.</p>
      {film && <Film key={film.id} film={film} next={films[films.findIndex((f) => f.id === film.id) + 1]} src={src} lesson={lesson?.(film.id)} onClose={() => setFilm(null)} onSeen={() => onSeen?.(film.id)} onNext={() => setOpen(films.findIndex((f) => f.id === film.id) + 1)} />}
      </div>
    </Page>
  );
}
