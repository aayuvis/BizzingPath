"use client";
/** The top of the Library, the same on Courses and on Videos and in the same place as every other tab: the name, then its sections. The search opens on the name's line, so nothing under it moves. */
import { Search, X } from "lucide-react";
import { SubNav } from "@/components/shell/SubNav";
import { BOX } from "@/components/tools/bits";

const PLACES = [["/library", "Courses"], ["/watch", "Videos"]] as const;

export function LibraryHead({ at, text, onText }: { at: "/library" | "/watch"; /** null: the search is closed */ text: string | null; onText: (t: string | null) => void }) {
  const name = PLACES.find(([href]) => href === at)![1].toLowerCase(), open = text !== null;
  return (
    <>
      <header className="relative mb-7">
        <h1 className={`text-[2.6rem] lg:text-[3.4rem] ${open ? "invisible" : ""}`}>Library</h1>
        <div className="absolute inset-y-0 right-0 flex items-center gap-3 data-[open=true]:left-0" data-open={open}>
          {open && <label className="flex-1"><span className="sr-only">Search {name}</span><input autoFocus type="search" value={text} maxLength={60} autoComplete="off" placeholder="Salary, small talk, my boss" onChange={(e) => onText(e.target.value)} className={BOX} /></label>}
          <button type="button" aria-label={open ? "Close search" : `Search ${name}`} onClick={() => onText(open ? null : "")} className="grid size-12 shrink-0 place-items-center rounded-full bg-surface hover:bg-surface-muted">{open ? <X size={21} aria-hidden /> : <Search size={21} aria-hidden />}</button>
        </div>
      </header>
      <SubNav label="Library" items={PLACES} at={at} />
    </>
  );
}
