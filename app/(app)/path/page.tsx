import { Suspense } from "react";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { Check, ChevronDown, Lock } from "lucide-react";
import { Page } from "@/components/shell/Page";
import { ButtonLink } from "@/components/ui/Button";
import { MasteryRing } from "@/components/MasteryRing";
import { loadFramework, loadPath } from "@/lib/content/load";
import { levelLive } from "@/lib/flags";
import { levelAccent, pillar as pillarColor } from "@/lib/design/tokens";
import { currentLens } from "@/lib/prefs";
import { currentPosition } from "@/lib/progress";

export const metadata = { title: "Path" };

const photo = (key: string) => {
  const name = `photo-${key.toLowerCase()}`;
  return existsSync(join(process.cwd(), "public/art", `${name}-sm.webp`)) ? `/art/${name}-sm.webp` : null;
};

/**
 * The Path, guided: the level you are on is open with your next lesson marked;
 * the others are folded. Locked levels still show their items (§6.1).
 */
export default function PathScreen() {
  return (
    <Page eyebrow="Path" title="Your path">
      <Suspense fallback={<div className="h-[60vh]" />}>
        <Levels />
      </Suspense>
    </Page>
  );
}

async function Levels() {
  const fw = loadFramework();
  const path = loadPath(await currentLens());
  const at = await currentPosition(path);
  const curIdx = path.findIndex((p) => p.id === at.packId);
  const curLevel = path[curIdx]?.level;

  return (
    <div className="flex flex-col gap-4">
      {fw.levels.map((lv) => {
        const live = levelLive(lv.key) && lv.key !== "AD";
        const packs = path.filter((p) => p.level === lv.key);
        const items = fw.items.filter((i) => i.levelKey === lv.key);
        const rows = live
          ? packs.map((p) => ({ id: p.itemId, title: p.title, pillar: items.find((i) => i.id === p.itemId)?.pillar ?? null, noun: items.find((i) => i.id === p.itemId)?.itemNoun ?? "Lesson", at: path.indexOf(p) }))
          : items.sort((a, b) => a.order - b.order).map((i) => ({ id: i.id, title: i.title, pillar: i.pillar, noun: i.itemNoun, at: -1 }));
        const done = rows.filter((r) => r.at >= 0 && r.at < curIdx).length;
        const img = photo(lv.key);
        return (
          <details key={lv.key} open={lv.key === curLevel} className="group overflow-hidden rounded-card border border-line bg-surface">
            <summary className="relative flex min-h-[104px] cursor-pointer list-none items-end bg-night text-white [&::-webkit-details-marker]:hidden">
              {img && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-55" />
              )}
              <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#0A1630] via-[#0A1630]/80 to-transparent" />
              <span className="relative flex w-full items-end justify-between gap-3 p-4">
                <span>
                  <span className="block text-[0.72rem] font-semibold uppercase tracking-[0.12em] text-[#C9A45E]">
                    {lv.key === "AD" ? "American door" : `Level ${lv.level} · ${lv.name}`}
                  </span>
                  <span className="block font-display text-[1.25rem] font-semibold leading-tight">{lv.frameworkName}</span>
                  <span className="mt-0.5 block text-[0.82rem] text-[#C4CDDD] tnum">
                    {live ? `${done} of ${rows.length} done` : "Coming soon"}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {!live && <Lock aria-hidden size={16} className="text-[#C4CDDD]" />}
                  <ChevronDown aria-hidden size={20} className="transition-transform group-open:rotate-180" />
                </span>
              </span>
            </summary>
            <ol className="divide-y divide-line">
              {rows.map((r) => {
                const color = r.pillar ? pillarColor[r.pillar] : levelAccent[lv.key];
                const isDone = r.at >= 0 && r.at < curIdx;
                const isNext = r.at === curIdx;
                return (
                  <li key={r.id} className={`flex items-center gap-3 px-4 py-3 ${isNext ? "bg-lens-tint" : ""} ${live ? "" : "opacity-70"}`}>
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
