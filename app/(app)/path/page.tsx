import { Lock } from "lucide-react";
import { Page } from "@/components/shell/Page";
import { MasteryRing } from "@/components/MasteryRing";
import { loadFramework } from "@/lib/content/load";
import { levelLive } from "@/lib/flags";
import { levelAccent, pillar as pillarColor } from "@/lib/design/tokens";
import { PILLARS } from "@/lib/content/schemas";

export const metadata = { title: "Path" };

/** Every framework, as cards in pillar order. Locked levels still show their items (§6.1). */
export default function PathScreen() {
  const fw = loadFramework();
  return (
    <Page eyebrow="Path" title="Your path">
      <div className="flex flex-col gap-10">
        {fw.levels.map((lv) => {
          const live = levelLive(lv.key);
          const items = fw.items
            .filter((i) => i.levelKey === lv.key)
            .sort(
              (a, b) =>
                (a.pillar ? PILLARS.indexOf(a.pillar) : 0) - (b.pillar ? PILLARS.indexOf(b.pillar) : 0) || a.order - b.order,
            );
          return (
            <section key={lv.key} aria-labelledby={`lv-${lv.key}`}>
              <header className="mb-3 flex items-baseline justify-between gap-3">
                <div>
                  <p className="text-[0.8rem] font-medium uppercase tracking-[0.08em] text-ink-muted">
                    {lv.key === "AD" ? "American door" : `Level ${lv.level} · ${lv.name}`}
                  </p>
                  <h2 id={`lv-${lv.key}`} className="text-[1.35rem] font-semibold">
                    {lv.frameworkName}
                  </h2>
                </div>
                {!live && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[0.78rem] text-ink-muted">
                    <Lock aria-hidden size={13} /> Coming soon
                  </span>
                )}
              </header>
              <ul className="grid gap-2 sm:grid-cols-2">
                {items.map((it) => {
                  const color = it.pillar ? pillarColor[it.pillar] : levelAccent[lv.key];
                  return (
                    <li
                      key={it.id}
                      className={`flex items-center gap-3 rounded-xl border border-line bg-surface p-3 ${live ? "" : "opacity-70"}`}
                      style={{ borderLeft: `4px solid ${color}` }}
                    >
                      <MasteryRing state={null} color={color} />
                      <div className="min-w-0">
                        <p className="text-[0.78rem] text-ink-muted">
                          {it.itemNoun} {it.id}
                          {it.pillar ? ` · ${it.pillar}` : ""}
                        </p>
                        <p className="font-medium leading-snug">{it.title}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </Page>
  );
}
