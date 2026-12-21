import Link from "next/link";
import { loadIndex, loadFramework, LENS_LABEL, LEVEL_LABEL } from "@/lib/content/load";
import { LENSES, LEVELS, FLAG_KINDS } from "@/lib/content/schemas";
import { FlagChip } from "@/components/admin/FlagChip";
import { AdminOnly } from "@/components/admin/AdminOnly";

type SP = { lens?: string; level?: string; flag?: string; q?: string };

export default function ContentIndexPage({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <AdminOnly>
      <ContentIndex searchParams={searchParams} />
    </AdminOnly>
  );
}

async function ContentIndex({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const all = loadIndex();
  const fw = new Map(loadFramework().items.map((i) => [i.id, i]));
  const q = (sp.q ?? "").trim().toLowerCase();
  const rows = all.filter(
    (p) =>
      (!sp.lens || p.lens === sp.lens) &&
      (!sp.level || p.level === sp.level) &&
      (!sp.flag || (sp.flag === "warnings" ? p.warnings > 0 : p.flags.includes(sp.flag as never))) &&
      (!q || `${p.id} ${p.title} ${fw.get(p.itemId)?.title ?? ""}`.toLowerCase().includes(q)),
  );
  const count = (k: string) => all.filter((p) => p.flags.includes(k as never)).length;
  const select = "rounded-control border border-line bg-surface px-3 py-2";
  return (
    <main className="mx-auto max-w-[1100px] px-5 py-6">
      <h1 className="mb-1 text-[1.6rem] font-semibold">Lesson packs</h1>
      <p className="mb-5 text-ink-muted">
        {all.length} packs · {FLAG_KINDS.map((k) => `${count(k)} ${k.replace(/_/g, " ")}`).join(" · ")}
      </p>
      <form className="mb-5 flex flex-wrap gap-2" action="/admin/content">
        <select name="lens" defaultValue={sp.lens ?? ""} className={select} aria-label="Lens">
          <option value="">All lenses</option>
          {LENSES.map((l) => (
            <option key={l} value={l}>
              {LENS_LABEL[l]}
            </option>
          ))}
        </select>
        <select name="level" defaultValue={sp.level ?? ""} className={select} aria-label="Level">
          <option value="">All levels</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {LEVEL_LABEL[l]}
            </option>
          ))}
        </select>
        <select name="flag" defaultValue={sp.flag ?? ""} className={select} aria-label="Flag">
          <option value="">Any flag</option>
          {FLAG_KINDS.map((k) => (
            <option key={k} value={k}>
              {k.replace(/_/g, " ")}
            </option>
          ))}
          <option value="warnings">has warnings</option>
        </select>
        <input name="q" defaultValue={sp.q ?? ""} placeholder="Search id or title" className={`${select} min-w-0 flex-1`} aria-label="Search" />
        <button className="rounded-control bg-accent px-4 py-2 font-semibold text-accent-ink">Filter</button>
      </form>
      <p className="mb-2 text-[0.85rem] text-ink-muted">{rows.length} shown</p>
      <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
        {rows.map((p) => (
          <li key={p.id}>
            <Link href={`/admin/content/${p.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-surface-muted">
              <code className="w-28 shrink-0 text-[0.82rem] text-ink-muted">{p.id}</code>
              <span className="min-w-0 flex-1 font-medium">{p.title}</span>
              <span className="flex flex-wrap gap-1">
                {p.flags.map((f) => (
                  <FlagChip key={f} kind={f} />
                ))}
                {p.warnings > 0 && <FlagChip kind="warning" label={`${p.warnings} warning${p.warnings > 1 ? "s" : ""}`} />}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
