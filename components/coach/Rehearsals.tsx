"use client";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Inline } from "@/components/content/Inline";
import { SwipeDoor } from "@/components/feed/SwipeDoor";
import { ButtonLink } from "@/components/ui/Button";
import { ROOMS } from "@/lib/rehearsals";
import { usePath } from "@/lib/usePath";

/** Every rehearsal the lessons hold, folded by the room it happens in. */
export function Rehearsals({ photo }: { photo: React.ReactNode }) {
  const s = usePath();
  if (!s.ready) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const all = s.path.filter((p) => p.roleplay);
  const rooms = ROOMS.map((r) => ({ name: r.name, list: all.filter((p) => r.items.includes(p.itemId)) })).filter((r) => r.list.length);
  return (
    <>
      <div className="mb-8 grid gap-3 lg:grid-cols-2">
        <section className="relative isolate flex min-h-[280px] flex-col justify-end overflow-hidden rounded-[26px] bg-surface p-5 lg:p-7">
          {photo}
          <h2 className="mb-4 text-[2.3rem] lg:text-[2.8rem]">Run tonight’s rehearsal</h2>
          <ButtonLink href="/session/evening" className="w-full sm:w-auto sm:self-start">Start</ButtonLink>
        </section>
        <SwipeDoor href="/swipe/coach" line="They say this. What do you say?" photos={["/art/face-m2.webp", "/art/face-f3.webp", "/art/face-m4.webp"]} />
      </div>
      <h2 className="mb-3 text-[1.7rem]">Pick a room</h2>
      <div className="grid items-start gap-2 lg:grid-cols-2">
        {rooms.map((r) => (
          <details key={r.name} name="room" className="group rounded-card bg-surface">
            <summary className="flex min-h-[68px] cursor-pointer list-none items-center gap-4 px-5 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1 text-[1.12rem] font-bold">{r.name}</span>
              <span className="tnum text-ink-muted">{r.list.length}</span>
              <span aria-hidden className="font-display text-[1.6rem] text-accent transition-transform group-open:rotate-45">+</span>
            </summary>
            <ul className="border-t border-line">
              {r.list.map((p) => (
                <li key={p.id} className="border-b border-line last:border-0">
                  <Link href={`/lesson/${p.id}?at=practice`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-surface-muted">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug">{p.title}</span>
                      <span className="mt-0.5 line-clamp-2 block text-[0.92rem] text-ink-muted"><Inline text={p.roleplay!.scene.charAt(0).toUpperCase() + p.roleplay!.scene.slice(1)} /></span>
                    </span>
                    <ChevronRight size={18} aria-hidden className="shrink-0 text-ink-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </>
  );
}
