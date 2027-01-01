"use client";
/** What a search finds: this tab's own things first, then the other tab's, so nothing has to be searched for twice. */
import type { Session } from "@/lib/library";
import { search } from "@/lib/search";
import { Row } from "./bits";
import { useIndex } from "./useIndex";
import type { useLibrary } from "./useLibrary";

export function Found({ text, at, l, onOpen }: { text: string; at: "/library" | "/watch"; l: NonNullable<ReturnType<typeof useLibrary>>; /** a video, on the Videos tab, opens in place */ onOpen?: (ref: string) => void }) {
  const index = useIndex();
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
