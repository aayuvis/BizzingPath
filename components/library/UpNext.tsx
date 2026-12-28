"use client";
/** What they chose from the Library, in the lesson's place on Today. */
import Link from "next/link";
import { Play } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import type { Lens } from "@/lib/content/schemas";
import { sessionOf, type Program } from "@/lib/library";
import { savePlan } from "@/lib/lesson/state";
import { drop } from "@/lib/plan";
import { meta } from "./bits";

export function UpNext({ up, lens, className, lesson }: { up: { ref: string; program?: Program }; lens: Lens; className: string; /** the lesson it stands in front of */ lesson: { id: string; itemId: string; title: string } }) {
  const s = sessionOf(up.ref, lens)!, p = up.program;
  return (
    <section className={s.kind === "video" ? "flex flex-col overflow-hidden rounded-[26px] bg-surface p-6 lg:p-9" : className}>
      {s.kind === "video" ? (
        <Link href={s.href} tabIndex={-1} aria-hidden className="relative -mx-6 -mt-6 mb-6 block aspect-video overflow-hidden lg:-mx-9 lg:-mt-9">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset(s.img)} alt="" className="h-full w-full object-cover" />
          <span className="absolute inset-0 m-auto grid size-16 place-items-center rounded-full bg-night/75"><Play size={26} fill="currentColor" /></span>
        </Link>
      ) : (<>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(s.img)} alt="" className="absolute inset-x-0 top-0 -z-10 h-[78%] w-full object-cover object-[50%_18%]" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-surface from-28% via-surface/85 via-52% to-transparent to-80%" />
      </>)}
      {p ? <Link href={`/journeys/${p.id}`} className="tag mb-3 self-start text-accent underline-offset-4 hover:underline">{p.title} · {p.sessions.indexOf(up.ref) + 1} of {p.sessions.length}</Link> : <p className="tag mb-3 text-accent">From your list</p>}
      <h1 className="text-[3.4rem] !leading-[0.88] lg:text-[4.8rem]">{s.title}</h1>
      <p className="mt-4 text-[1.15rem] font-semibold">{meta(s)}</p>
      <ButtonLink href={s.href} className="mt-6 min-h-16 w-full">Start</ButtonLink>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-5">
        {lesson.itemId !== up.ref && <Link href={`/lesson/${lesson.id}`} className="flex min-h-12 items-center font-semibold text-ink-muted underline underline-offset-4 hover:text-ink">Or: {lesson.title}</Link>}
        {!p && <button type="button" onClick={() => savePlan((x) => drop(x, up.ref))} className="min-h-12 font-semibold text-ink-muted underline underline-offset-4 hover:text-ink">Take it off</button>}
      </div>
    </section>
  );
}
