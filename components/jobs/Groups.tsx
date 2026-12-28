"use client";
/** Groups by area: a search box and two menus. Nothing chosen here is kept. */
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { BOX } from "@/components/tools/bits";
import { buttonClass } from "@/components/ui/Button";
import { AREAS, findGroups, HUNT } from "@/lib/jobs";
import { Opens, type Want } from "./JobsView";

const MANY = 8;
export function Groups({ want, setWant, links }: { want: Want; setWant: (w: Want) => void; links: { label: string; url: string }[] }) {
  const [text, setText] = useState(""), [field, setField] = useState("all"), [all, setAll] = useState(false);
  const area = AREAS.includes(want.area) ? want.area : "", found = findGroups({ text, area, field }), shown = all ? found : found.slice(0, MANY);
  const name = "mb-1.5 block font-semibold";
  return (
    <section aria-label="Groups" className="mb-6">
      <div className="mb-4 grid gap-3 rounded-card border-2 border-line p-5 sm:grid-cols-2">
        <label className="block sm:col-span-2"><span className={name}>Search</span><input type="search" className={BOX} autoComplete="off" maxLength={60} value={text} placeholder="Women, startups, Japan" onChange={(e) => { setText(e.target.value); setAll(false); }} /></label>
        <label className="block"><span className={name}>Your area</span><select className={`${BOX} min-h-12`} value={area} onChange={(e) => { setWant({ ...want, area: e.target.value }); setAll(false); }}><option value="">Somewhere else</option>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></label>
        <label className="block"><span className={name}>Your field</span><select className={`${BOX} min-h-12`} value={field} onChange={(e) => { setField(e.target.value); setAll(false); }}>{HUNT.fields.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
      </div>
      <p role="status" className="mb-3 text-ink-muted">{found.length === 0 ? "Nothing with those words. Try one word less." : `${found.length} ${found.length === 1 ? "group" : "groups"}`}</p>
      <ul className="grid gap-2.5">
        {shown.map((g) => (
          <li key={g.name + g.url} className="overflow-hidden rounded-card bg-surface">
            <a href={g.url} target="_blank" rel="noreferrer" className="flex items-center gap-4 p-4 pb-2 hover:bg-surface-muted">
              <span className="min-w-0 flex-1">
                <span className="block text-[1.1rem] font-semibold">{g.name}</span>
                <span className="block text-ink-muted">{g.for}</span>
                <span className="mt-1.5 block text-[0.92rem]">{[g.metro ?? (area && g.metros?.includes(area) ? `Has a chapter in ${area}` : "National. Look for your chapter"), g.cost === "free" ? "Free" : g.cost === "some free" ? "Some events free" : g.cost === "paid" ? "Costs money" : null].filter(Boolean).join(" · ")}</span>
                {g.note && <span className="mt-1 block text-[0.92rem] text-ink-muted">{g.note}</span>}
              </span>
              <ArrowUpRight size={18} aria-hidden className="shrink-0" />
            </a>
            <a href={`https://www.google.com/search?${new URLSearchParams({ q: `${g.name} ${g.metro ?? area} events`.replace(/\s+/g, " ") })}`} target="_blank" rel="noreferrer" className="flex min-h-11 items-center px-4 pb-1 text-[0.92rem] text-ink-muted underline underline-offset-4">Link moved? Search for it</a>
          </li>
        ))}
      </ul>
      {!all && found.length > MANY && <button type="button" onClick={() => setAll(true)} className={buttonClass("secondary", "mt-3 w-full")}>Show all {found.length}</button>}
      <p className="mb-5 mt-3 text-[0.92rem] text-ink-muted">{HUNT.checked}</p>
      <label className="mb-3 block"><span className={name}>Not there? Search for events about</span><input className={BOX} autoComplete="off" maxLength={80} value={want.job} placeholder="Supply chain" onChange={(e) => setWant({ ...want, job: e.target.value })} /></label>
      <Opens links={links} ready={want.job.trim().length > 1} />
    </section>
  );
}
