"use client";
import { Check, ChevronDown, Lock } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { MasteryRing } from "@/components/MasteryRing";
import { levelAccent, pillar as pillarColor } from "@/lib/design/tokens";
import type { Framework } from "@/lib/content/schemas";
import { usePath } from "@/lib/usePath";

type Level = Framework["levels"][number] & { live: boolean; photo: string | null };
type Item = Framework["items"][number];

/**
 * The Path, guided: the level you are on is open with your next lesson marked;
 * the others are folded. Locked levels still show their items (§6.1).
 */
export function PathView({ levels, items }: { levels: Level[]; items: Item[] }) {
  const s = usePath();
  const path = s.ready ? s.path : [];
  const curIdx = s.ready ? path.findIndex((p) => p.id === s.at.packId) : -1;
  const curLevel = path[curIdx]?.level ?? "L0";

  return (
    <div className="flex flex-col gap-4">
      {levels.map((lv) => {
        const its = items.filter((i) => i.levelKey === lv.key);
        const packs = path.filter((p) => p.level === lv.key);
        const rows =
          lv.live && packs.length
            ? packs.map((p) => {
                const it = its.find((i) => i.id === p.itemId);
                return { id: p.itemId, title: p.title, pillar: it?.pillar ?? null, noun: it?.itemNoun ?? "Lesson", at: path.indexOf(p) };
              })
            : [...its].sort((a, b) => a.order - b.order).map((i) => ({ id: i.id, title: i.title, pillar: i.pillar ?? null, noun: i.itemNoun, at: -1 }));
        const done = rows.filter((r) => r.at >= 0 && r.at < curIdx).length;
        return (
          <details key={`${lv.key}-${s.ready}`} open={lv.key === curLevel} className="group overflow-hidden rounded-card border border-line bg-surface">
            <summary className="relative flex min-h-[104px] cursor-pointer list-none items-end bg-night text-white [&::-webkit-details-marker]:hidden">
              {lv.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={lv.photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-55" />
              )}
              <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#0A1630] via-[#0A1630]/80 to-transparent" />
              <span className="relative flex w-full items-end justify-between gap-3 p-4">
                <span>
                  <span className="block text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[#C9A45E]">
                    {lv.key === "AD" ? "American door" : `Level ${lv.level} · ${lv.name}`}
                  </span>
                  <span className="block font-display text-[1.25rem] font-semibold leading-tight">{lv.frameworkName}</span>
                  <span className="mt-0.5 block text-[0.82rem] text-[#C4CDDD] tnum">
                    {lv.live ? `${done} of ${rows.length} done` : "Coming soon"}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {!lv.live && <Lock aria-hidden size={16} className="text-[#C4CDDD]" />}
                  <ChevronDown aria-hidden size={20} className="transition-transform group-open:rotate-180" />
                </span>
              </span>
            </summary>
            <ol className="divide-y divide-line">
              {rows.map((r) => {
                const color = r.pillar ? pillarColor[r.pillar] : levelAccent[lv.key];
                const isDone = r.at >= 0 && r.at < curIdx;
                const isNext = r.at === curIdx && r.at >= 0;
                return (
                  <li key={r.id} className={`flex items-center gap-3 px-4 py-3 ${isNext ? "bg-lens-tint" : ""} ${lv.live ? "" : "opacity-70"}`}>
                    {isDone ? (
                      <span className="grid size-9 shrink-0 place-items-center rounded-full text-white" style={{ background: color }}>
                        <Check size={18} aria-label="Done" />
                      </span>
                    ) : (
                      <MasteryRing state={null} color={color} />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[0.75rem] text-ink-muted">
                        {r.noun} {r.id}
                        {r.pillar ? ` · ${r.pillar}` : ""}
                      </p>
                      <p className="font-medium leading-snug">{r.title}</p>
                    </div>
                    {isNext && (
                      <ButtonLink href="/session/commute" className="min-h-10 shrink-0 px-4 text-[0.9rem]">
                        Next
                      </ButtonLink>
                    )}
                  </li>
                );
              })}
            </ol>
          </details>
        );
      })}
    </div>
  );
}
