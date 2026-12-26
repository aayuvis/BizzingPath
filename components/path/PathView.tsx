"use client";
import Link from "next/link";
import { ChevronDown, Lock } from "lucide-react";
import { MasteryRing, type MasteryState } from "@/components/MasteryRing";
import { JourneyCards } from "@/components/journey/JourneyCards";
import { AtWork } from "./AtWork";
import { Minutes } from "./Minutes";
import { ButtonLink } from "@/components/ui/Button";
import type { Framework } from "@/lib/content/schemas";
import { levelAccent, pillar as pillarColor } from "@/lib/design/tokens";
import type { Evidence } from "@/lib/presence";
import { useEvidence, useProfile } from "@/lib/profile";
import { videoCount } from "@/lib/watch";
import { dayNumber } from "@/lib/today";
import { usePath } from "@/lib/usePath";

type Level = Framework["levels"][number] & { live: boolean; photo: string | null };
type Item = Framework["items"][number];
const mastery = (e?: Evidence): MasteryState => (!e?.learned ? null : e.proved ? "prove" : e.applied ? "apply" : "learn");

/** Your plan first (in your order, with why), then every level. Locked levels still show their lessons (§6.1). */
export function PathView({ levels, items }: { levels: Level[]; items: Item[] }) {
  const s = usePath();
  const ev = useEvidence();
  const profile = useProfile();
  if (!s.ready) return s.error ? <p className="text-ink-muted">Couldn’t load your path ({s.error}). Check your connection and reload.</p> : <div className="min-h-[80dvh]" aria-busy="true" />;
  const { path, at } = s;
  const day = dayNumber();
  const i = path.findIndex((p) => p.id === at.packId);
  const upcoming = [...path.slice(i), ...path.slice(0, i)].filter((p) => !ev[p.itemId]?.learned).slice(0, 5);

  return (
    <div className="flex flex-col gap-10">
      {upcoming.length > 0 && (
        <section aria-labelledby="next">
          <h2 id="next" className="mb-3 text-[1.7rem]">Up next</h2>
          <ol className="space-y-2">
            {upcoming.map((p, n) => (
              <li key={p.id} className={`flex items-center gap-4 rounded-card p-4 ${n ? "bg-surface" : "bg-lens-tint"}`}>
                <span className={`stat w-8 text-center text-[2.1rem] ${n ? "text-ink-muted" : "text-accent"}`}>{n + 1}</span>
                <Link href={`/lesson/${p.id}`} className="min-w-0 flex-1 hover:underline underline-offset-4">
                  <span className="block font-semibold leading-snug">{p.title}</span>
                  {profile?.reasons[p.itemId] && <span className="block text-[0.86rem] text-ink-muted">{profile.reasons[p.itemId]}</span>}
                </Link>
                {n === 0 && <ButtonLink href={`/lesson/${p.id}`} className="shrink-0">Next</ButtonLink>}
              </li>
            ))}
          </ol>
        </section>
      )}
      <AtWork byId={Object.fromEntries(path.map((p) => [p.id, p]))} day={day} />
      <Minutes path={path} at={at} day={day} />
      <JourneyCards />
      <section aria-labelledby="levels" className="flex flex-col gap-3">
        <h2 id="levels" className="text-[1.7rem]">Every level</h2>
        {levels.map((lv) => {
          const its = items.filter((x) => x.levelKey === lv.key).sort((a, b) => a.order - b.order);
          const open = its.filter((x) => path.some((p) => p.itemId === x.id)).length;
          const done = its.filter((x) => ev[x.id]?.learned).length;
          return (
            <details key={lv.key} className="group overflow-hidden rounded-card bg-surface">
              <summary className="relative isolate flex min-h-[112px] cursor-pointer list-none items-end [&::-webkit-details-marker]:hidden">
                {lv.photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={lv.photo} alt="" loading="lazy" className="absolute inset-y-0 right-0 -z-10 h-full w-2/3 object-cover" />
                )}
                <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-surface from-35% via-surface/80 to-surface/20" />
                <span className="flex w-full items-end gap-4 p-4">
                  <span className={`stat w-12 shrink-0 !leading-[0.8] ${lv.key === "AD" ? "text-[2.6rem]" : "text-[4rem]"}`} style={{ color: levelAccent[lv.key] }}>{lv.key === "AD" ? "US" : lv.level}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-[1.35rem] font-bold uppercase leading-none">{lv.frameworkName}</span>
                    <span className="tag mt-1.5 block">{lv.live && open ? `${done} of ${open} done` : "Coming soon"}</span>
                  </span>
                  {!(lv.live && open) && <Lock aria-hidden size={16} className="mb-1" />}
                  <ChevronDown aria-hidden size={20} className="shrink-0 transition-transform group-open:rotate-180" />
                </span>
              </summary>
              <ol className="divide-y divide-line">
                {its.map((x) => {
                  const pack = lv.live ? path.find((p) => p.itemId === x.id) : undefined;
                  const row = (
                    <>
                      <MasteryRing state={mastery(ev[x.id])} color={x.pillar ? pillarColor[x.pillar] : levelAccent[lv.key]} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium leading-snug">{pack?.title ?? x.title}</span>
                        <span className="block text-[0.78rem] text-ink-muted">{x.itemNoun} {x.id}{x.pillar ? ` · ${x.pillar}` : ""}{pack ? ` · ${videoCount(x.id)} to watch` : ""}{lv.live && !pack ? " · Coming soon" : ""}</span>
                      </span>
                    </>
                  );
                  return (
                    <li key={x.id}>
                      {pack ? <Link href={`/lesson/${pack.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-muted">{row}</Link> : <div className="flex items-center gap-3 px-4 py-3 text-ink-muted">{row}</div>}
                    </li>
                  );
                })}
              </ol>
            </details>
          );
        })}
      </section>
    </div>
  );
}
