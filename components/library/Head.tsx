"use client";
/** The top of the two libraries: Courses and Videos, one or the other, and a search that stays inside the one you're in. */
import Link from "next/link";
import { Search, X } from "lucide-react";
import { BOX } from "@/components/tools/bits";

const PLACES = [["/library", "Courses"], ["/watch", "Videos"]] as const;

export function LibraryHead({ at, text, onText }: { at: "/library" | "/watch"; /** null: the search is closed */ text: string | null; onText: (t: string | null) => void }) {
  const name = PLACES.find(([href]) => href === at)![1].toLowerCase(), open = text !== null;
  return (
    <header className="flex min-h-14 items-center justify-between gap-4">
      {open ? <label className="flex-1"><span className="sr-only">Search {name}</span><input autoFocus type="search" value={text} maxLength={60} autoComplete="off" placeholder="Salary, small talk, my boss" onChange={(e) => onText(e.target.value)} className={BOX} /></label> : (
        <nav aria-label="Library" className="flex gap-6 lg:gap-9">
          {PLACES.map(([href, label]) => <Link key={href} href={href} aria-current={href === at ? "page" : undefined} className={`flex min-h-12 items-center border-b-4 font-display text-[2.2rem] font-bold uppercase leading-none lg:text-[3rem] ${href === at ? "border-accent" : "border-transparent text-ink/55 hover:text-ink"}`}>{label}</Link>)}
        </nav>
      )}
      <button type="button" aria-label={open ? "Close search" : `Search ${name}`} onClick={() => onText(open ? null : "")} className="grid size-12 shrink-0 place-items-center rounded-full bg-surface hover:bg-surface-muted">{open ? <X size={21} aria-hidden /> : <Search size={21} aria-hidden />}</button>
    </header>
  );
}
