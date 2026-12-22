"use client";
/** The films' home: one big film to play now, then the row. */
import { useState } from "react";
import { Play } from "lucide-react";
import { Film, type FilmData } from "./Film";

type Src = { audio: (id: string) => string; whole?: (id: string) => Promise<string>; img: (key: string) => string };
const mins = (s: number) => `${Math.round(s / 60)} min`;

export function Watch({ films, src, poster }: { films: FilmData[]; src: Src; poster: Record<string, string> }) {
  const [open, setOpen] = useState<number | null>(null);
  const lead = films[0];
  return (
    <main className="min-h-dvh bg-bg pb-16 text-ink">
      <section className="relative flex min-h-[74dvh] flex-col justify-end overflow-hidden px-5 pb-8 pt-24 lg:px-14">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src.img("5b")} alt="" className="film-pan absolute inset-0 h-full w-full object-cover object-[50%_18%]" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-bg via-bg/50 to-bg/10" />
        <div className="relative max-w-[760px]">
          <h1 className="font-display text-[4.2rem] font-bold uppercase leading-[0.88] lg:text-[8rem]">The 24 Laws</h1>
          <p className="mb-6 mt-4 max-w-[32ch] text-[1.2rem] font-semibold leading-snug lg:text-[1.5rem]">{lead.line}</p>
          <button type="button" onClick={() => setOpen(0)} className="inline-flex min-h-14 items-center gap-3 rounded-control bg-accent px-7 text-[1.1rem] font-bold text-accent-ink"><Play size={22} fill="currentColor" aria-hidden />Play Law 1</button>
        </div>
      </section>
      <ul className="no-bar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pt-2 lg:scroll-px-14 lg:gap-5 lg:px-14">
        {films.map((f, i) => (
          <li key={f.id} className="w-[62vw] max-w-[290px] shrink-0 snap-start">
            <button type="button" onClick={() => setOpen(i)} className="group block w-full text-left">
              <span className="relative block aspect-[2/3] overflow-hidden rounded-card bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src.img(poster[f.id])} alt="" className="absolute inset-0 h-full w-full object-cover object-[50%_10%] transition-transform duration-500 group-hover:scale-105" />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-night via-night/40 to-transparent" />
                <span className="absolute inset-x-4 bottom-4">
                  <span className="stat block text-[4.6rem] text-accent">{f.n}</span>
                  <span className="mt-1 block font-display text-[1.75rem] font-bold uppercase leading-[0.95]">{f.title}</span>
                </span>
              </span>
              <span className="tnum mt-2 block text-[0.95rem] text-ink-muted">{mins(f.dur)}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-10 px-5 text-[0.85rem] text-ink-muted lg:px-14">Pictures and voices are made with AI. Scenes from history are dramatized.</p>
      {open !== null && <Film key={films[open].id} film={films[open]} next={films[open + 1]} src={src} onClose={() => setOpen(null)} onNext={() => setOpen(open + 1)} />}
    </main>
  );
}
