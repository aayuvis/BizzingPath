"use client";
import Link from "next/link";
import { Play } from "lucide-react";
import { asset } from "@/lib/base";
import { useKey } from "@/lib/lesson/state";

export interface FilmCard { id: string; n: number; title: string; line: string; poster: string; dur: number }

/** Today's film: the first one not seen yet. */
export function WatchCard({ films }: { films: FilmCard[] }) {
  const seen = useKey<string[]>("bp_watched", []) ?? [];
  const f = films.find((x) => !seen.includes(x.id)) ?? films[0];
  return (
    <Link href="/watch" className="group relative isolate flex min-h-[260px] flex-col justify-end overflow-hidden rounded-card bg-surface p-5 lg:p-7">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/watch/img/${f.poster}.webp`)} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_22%] transition-transform duration-500 group-hover:scale-105" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/60 to-night/10" />
      <span className="flex items-end justify-between gap-4">
        <span>
          <span className="tag mb-1.5 block text-accent">Film · {Math.round(f.dur / 60)} min</span>
          <span className="block font-display text-[2.1rem] font-bold uppercase leading-[0.95]">{f.title}</span>
        </span>
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-accent text-accent-ink"><Play size={24} fill="currentColor" className="ml-0.5" aria-hidden /></span>
      </span>
    </Link>
  );
}
