"use client";
import type { CSSProperties, ReactNode } from "react";
import type { LessonPack } from "@/lib/content/schemas";
import type { Step } from "@/lib/lesson/steps";
import { asset } from "@/lib/base";
import { faceFor } from "@/lib/daily";
import { levelAccent } from "@/lib/design/tokens";

type Kind = Step["kind"] | "finish";
/** How much of a phone the scene fills, and where the words begin. */
const TALL: Partial<Record<Kind, [string, string]>> = {
  practice: ["h-[64dvh]", "pt-[36dvh]"],
  beforeAfter: ["h-[46dvh]", "pt-[21dvh]"],
  compare: ["h-[44dvh]", "pt-[18dvh]"],
  quiz: ["h-[42dvh]", "pt-[16dvh]"],
  phrases: ["h-[36dvh]", "pt-[12dvh]"],
  hook: ["h-[74dvh]", "pt-[34dvh]"],
  private: ["h-[74dvh]", "pt-[34dvh]"],
  finish: ["h-[74dvh]", "pt-[30dvh]"],
  card: ["h-[42dvh]", "pt-[17dvh]"],
  story: ["h-[42dvh]", "pt-[17dvh]"],
  assignment: ["h-[42dvh]", "pt-[17dvh]"],
};
const PAN = ["50% 20%", "25% 30%", "75% 25%", "50% 45%", "35% 15%", "65% 35%"];

/**
 * A lesson happens somewhere: its scene behind the words, moving a little with every screen,
 * and its level's colour on everything you touch. On a desktop the scene has its own half.
 */
export function Stage({ pack, kind, at, children }: { pack: LessonPack; kind: Kind; at: number; children: ReactNode }) {
  const [tall, pad] = TALL[kind] ?? ["h-[26dvh] opacity-60", "pt-20"];
  const face = kind === "practice" && pack.roleplay ? faceFor(pack) : null; // you face the person you are answering
  const accent = levelAccent[pack.level];
  const vars = { "--accent": accent, "--lens-tint": `color-mix(in srgb, ${accent} 15%, #0E1013)` } as CSSProperties;
  return (
    <div style={vars} className="relative isolate min-h-dvh bg-bg pt-[env(safe-area-inset-top)] lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div aria-hidden className={`absolute inset-x-0 top-0 -z-10 overflow-hidden transition-[height,opacity] duration-500 lg:sticky lg:z-0 lg:h-dvh lg:opacity-100 ${tall}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img key={face ?? "scene"} src={asset(`/art/${face ?? `scene-${pack.itemId}`}.webp`)} alt="" onError={(e) => (e.currentTarget.style.display = "none")} className="drift h-full w-full object-cover transition-[object-position] duration-1000" style={{ objectPosition: face ? "50% 25%" : PAN[at % PAN.length] }} />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/55 via-45% to-bg/20 lg:bg-gradient-to-l lg:via-transparent lg:via-25% lg:to-transparent" />
      </div>
      <div className={`flex min-h-dvh min-w-0 flex-col ${pad} lg:pt-0`}>{children}</div>
    </div>
  );
}
