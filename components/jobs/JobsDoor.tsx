"use client";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { asset } from "@/lib/base";
import { HUNT, nextHunt, type HuntLog } from "@/lib/jobs";
import { useKey } from "@/lib/lesson/state";

export function JobsDoor() {
  const done = useKey<HuntLog>("bp_jobs", []) ?? [], next = done.length ? HUNT.steps.find((s) => s.id === nextHunt(done)) : null;
  return (
    <Link href="/jobs" className="flex min-h-[112px] items-center gap-4 overflow-hidden rounded-card bg-surface pr-5 hover:bg-surface-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("/art/scene-H3.webp")} alt="" className="min-h-[112px] w-[104px] shrink-0 self-stretch object-cover object-[50%_25%]" />
      <span className="min-w-0 flex-1 py-3">
        <span className="block font-display text-[1.6rem] font-bold uppercase leading-[0.95]">{HUNT.title}</span>
        <span className="mt-1.5 block font-semibold text-accent">{next ? `Next: ${next.title}` : HUNT.short}</span>
      </span>
      <ChevronRight size={20} aria-hidden className="shrink-0 text-ink-muted" />
    </Link>
  );
}
