"use client";
/** What a search finds: this tab's own things first, then the other tab's, so nothing has to be searched for twice. */
import { useEffect, useState } from "react";
import { asset } from "@/lib/base";
import type { Session } from "@/lib/library";
import { search, type Index } from "@/lib/search";
import { Row } from "./bits";
import type { useLibrary } from "./useLibrary";

let asked: Promise<Index> | undefined;
/** Asked for once; if it fails (offline), titles are searched and the next search asks again. */
const load = () => (asked ??= fetch(asset("/data/search.json")).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Index>; }).catch((e) => { asked = undefined; throw e; }));

export function Found({ text, at, l, onOpen }: { text: string; at: "/library" | "/watch"; l: NonNullable<ReturnType<typeof useLibrary>>; /** a video, on the Videos tab, opens in place */ onOpen?: (ref: string) => void }) {
  const [index, setIndex] = useState<Index | null>();
  useEffect(() => { let on = true; load().then((x) => on && setIndex(x), () => on && setIndex(null)); return () => { on = false; }; }, []);
  if (index === undefined) return <p role="status" className="text-ink-muted">Searching</p>;
  const all = search(text, l.lens, index ?? undefined), videos = all.filter((s) => s.kind === "video"), courses = all.filter((s) => s.kind !== "video");
  const [own, other, name] = at === "/watch" ? [videos, courses, "In Courses"] : [courses, videos, "In Videos"];
  const rows = (list: Session[], n: number) => (
    <ul className="grid gap-2 lg:grid-cols-2">{list.slice(0, n).map((s) => <li key={s.ref}><Row s={s} done={s.kind === "program" ? l.over(s.ref.slice(2)) : l.done(s.ref)} onOpen={onOpen && s.kind === "video" ? () => onOpen(s.ref) : undefined} /></li>)}</ul>
  );
  return (
    <>
      <section aria-label="Found">
        <p role="status" className="mb-3 text-ink-muted">{own.length ? `${Math.min(own.length, 40)} found` : all.length ? "Nothing on this tab, but see below." : "Nothing about that yet. Try another word, like salary, meetings or email."}</p>
        {rows(own, 40)}
      </section>
      {other.length > 0 && <section aria-label={name} className="mt-8"><h2 className="mb-3 text-[1.7rem]">{name}</h2>{rows(other, 12)}</section>}
    </>
  );
}
