"use client";
import Link from "next/link";
import { CalendarClock, ChevronRight } from "lucide-react";
import { Inline } from "@/components/content/Inline";
import { AccentCard } from "@/components/accent/AccentCard";
import { DressCard } from "@/components/dress/DressCard";
import { UsaCard } from "@/components/usa/UsaCard";
import { ButtonLink } from "@/components/ui/Button";
import { usePath } from "@/lib/usePath";

/** Every rehearsal the lessons hold, in your plan's order. */
export function PracticeView({ photo }: { photo: React.ReactNode }) {
  const s = usePath();
  if (!s.ready) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const list = s.path.filter((p) => p.roleplay);
  return (
    <>
      <div className="mb-4 grid gap-4 lg:grid-cols-2"><AccentCard /><DressCard /><UsaCard />
        <Link href="/tomorrow" className="flex min-h-[110px] items-center gap-5 rounded-card bg-surface p-5 hover:bg-surface-muted"><CalendarClock size={30} aria-hidden className="shrink-0 text-accent" /><span className="flex-1"><span className="block font-display text-[1.7rem] font-bold uppercase leading-none">Tomorrow</span><span className="mt-1.5 block text-ink-muted">Get ready for a meeting, a dinner or a hard talk.</span></span><ChevronRight size={20} aria-hidden className="text-ink-muted" /></Link>
      </div>
      <section className="relative isolate mb-8 flex min-h-[280px] flex-col justify-end overflow-hidden rounded-card bg-surface p-5 lg:p-7">
        {photo}
        <h2 className="mb-4 text-[2.3rem] lg:text-[3rem]">Run tonight’s rehearsal</h2>
        <ButtonLink href="/session/evening" className="w-full sm:w-auto sm:self-start">Start</ButtonLink>
      </section>
      <h2 className="mb-3 text-[1.7rem]">All rehearsals <span className="text-ink-muted">{list.length}</span></h2>
      <ul className="grid gap-2 lg:grid-cols-2">
        {list.map((p) => (
          <li key={p.id}>
            <Link href={`/lesson/${p.id}?at=practice`} className="flex h-full items-center gap-3 rounded-card bg-surface p-4 hover:bg-surface-muted">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug">{p.title}</span>
                <span className="mt-0.5 line-clamp-2 block text-[0.88rem] text-ink-muted"><Inline text={p.roleplay!.scene.charAt(0).toUpperCase() + p.roleplay!.scene.slice(1)} /></span>
              </span>
              <ChevronRight size={18} aria-hidden className="shrink-0 text-ink-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
