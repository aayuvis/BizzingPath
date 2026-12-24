"use client";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Inline } from "@/components/content/Inline";
import { AccentCard } from "@/components/accent/AccentCard";
import { CultureCard } from "@/components/culture/CultureCard";
import { DressCard } from "@/components/dress/DressCard";
import { ToolsCard } from "@/components/tools/ToolsCard";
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
      <div className="mb-4 grid gap-4 lg:grid-cols-2"><AccentCard /><DressCard /><ToolsCard /><UsaCard /><CultureCard />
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
