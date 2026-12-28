"use client";
/** The interview plan's doors: on Today while it presses, and at the top of Coach. */
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { asset } from "@/lib/base";
import { dayName } from "@/lib/coach/moments";
import { nextStep, phaseOf, PLAN, PUSH, type Interview } from "@/lib/interview";
import { useKey } from "@/lib/lesson/state";

const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

export function InterviewNext({ p, today }: { p: Interview | null; today: number }) {
  const ph = p && phaseOf(p, today), step = p && PLAN.steps.find((s) => s.id === nextStep(p));
  const [title, sub] = !p || ph === "end" ? [PLAN.title, PLAN.promise]
    : ph === "prep" ? [p.due === null ? PUSH.short : `Interview ${dayName(p.due, today)}`, step ? `Next: ${step.title}` : "You’re ready"]
    : ph === "how" ? [PLAN.after.how, PUSH.short]
    : ph === "thanks" ? ["Say thank you", "Three lines, today"]
    : ph === "wait" ? ["Waiting to hear", cap(dayName(p.hear!, today))]
    : [PLAN.after.wrote, PUSH.short];
  return (
    <Link href="/interview" className="flex min-h-[112px] items-center gap-4 overflow-hidden rounded-card bg-surface pr-5 hover:bg-surface-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/art/${PUSH.photo}.webp`)} alt="" className="min-h-[112px] w-[104px] shrink-0 self-stretch object-cover" style={{ objectPosition: PUSH.pos ?? "50% 25%" }} />
      <span className="min-w-0 flex-1 py-3">
        <span className="block font-display text-[1.6rem] font-bold uppercase leading-[0.95]">{title}</span>
        <span className="mt-1.5 block font-semibold text-accent">{sub}</span>
      </span>
      <ChevronRight size={20} aria-hidden className="shrink-0 text-ink-muted" />
    </Link>
  );
}
export const InterviewDoor = ({ today }: { today: number }) => <InterviewNext p={useKey<Interview | null>("bp_interview", null)} today={today} />;
