"use client";
import Link from "next/link";
import { Check } from "lucide-react";
import { MasteryRing, type MasteryState } from "@/components/MasteryRing";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { journeyPackId, nextIn, type Journey } from "@/lib/journeys";
import { toggleJourney } from "@/lib/lesson/state";
import { useEvidence } from "@/lib/profile";
import { levelAccent } from "@/lib/design/tokens";
import { useAdded, useDone } from "./useJourneys";

/** One journey: its lessons in order, and a tap to put it on Today. */
export function JourneyView({ journey: j, titles }: { journey: Journey; titles: Record<string, string> }) {
  const added = useAdded();
  const done = useDone();
  const ev = useEvidence();
  const on = !!added?.includes(j.id);
  const nxt = nextIn(j, done);
  const state = (item: string): MasteryState => (!ev[item]?.learned ? null : ev[item].proved ? "prove" : ev[item].applied ? "apply" : "learn");
  return (
    <div className="lg:grid lg:grid-cols-[1fr_1.2fr] lg:items-start lg:gap-6">
      <section className="relative isolate mb-5 flex min-h-[590px] flex-col justify-end overflow-hidden rounded-[26px] bg-surface p-6 lg:sticky lg:top-6 lg:min-h-[600px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(`/art/scene-${j.cover}.webp`)} alt="" className="absolute inset-x-0 top-0 -z-10 h-[78%] w-full object-cover object-[50%_10%] lg:h-full" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-bg via-bg/70 via-45% to-transparent" />
        <h1 className="text-[2.8rem] !leading-[0.92] lg:text-[3.4rem]">{j.title}</h1>
        <p className="mb-5 mt-3 text-[1.05rem]">{j.line}</p>
        <Link href={`/lesson/${journeyPackId(nxt ?? j.lessons[0])}`} className={buttonClass("primary", "w-full")}>{!nxt ? "Do it again" : nxt === j.lessons[0] ? "Start" : "Go on"}</Link>
        <button type="button" aria-pressed={on} disabled={!added} onClick={() => toggleJourney(j.id)} className={buttonClass("secondary", "mt-2.5 w-full")}>
          {on && <Check size={18} aria-hidden />}{on ? "On Today" : "Put it on Today"}
        </button>
      </section>
      <ol className="space-y-2">
        {j.lessons.map((item, i) => (
          <li key={item}>
            <Link href={`/lesson/${journeyPackId(item)}`} className={`flex items-center gap-4 rounded-card p-3 pr-5 hover:bg-surface-muted ${item === nxt ? "bg-lens-tint" : "bg-surface"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset(`/art/scene-${item}.webp`)} alt="" loading="lazy" className="size-16 shrink-0 rounded-[14px] object-cover object-[50%_20%]" />
              <span className="min-w-0 flex-1 font-semibold leading-snug"><span className="stat mr-2 text-ink-muted">{i + 1}</span>{titles[item]}</span>
              <MasteryRing state={state(item)} color={levelAccent.L2} />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
