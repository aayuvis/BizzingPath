import { Suspense } from "react";
import { loadIndex, loadFramework } from "@/lib/content/load";
import { FLAG_KINDS } from "@/lib/content/schemas";
import { PackList } from "@/components/admin/PackList";

/** Built once; the filters run in the browser (a static site has no query strings on the server). */
export default function ContentIndexPage() {
  const all = loadIndex();
  const fw = new Map(loadFramework().items.map((i) => [i.id, i.title]));
  const rows = all.map((p) => ({ id: p.id, lens: p.lens, level: p.level, title: p.title, item: fw.get(p.itemId) ?? "", flags: p.flags, warnings: p.warnings }));
  const count = (k: string) => all.filter((p) => p.flags.includes(k as never)).length;
  return (
    <main className="mx-auto max-w-[1100px] px-5 py-6">
      <h1 className="mb-1 text-[1.6rem] font-semibold">Lesson packs</h1>
      <p className="mb-5 text-ink-muted">
        {all.length} packs · {FLAG_KINDS.map((k) => `${count(k)} ${k.replace(/_/g, " ")}`).join(" · ")}
      </p>
      <Suspense fallback={<p className="text-ink-muted">Loading…</p>}>
        <PackList rows={rows} />
      </Suspense>
    </main>
  );
}
