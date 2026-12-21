"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LENSES, LEVELS, FLAG_KINDS } from "@/lib/content/schemas";
type FlagKind = (typeof FLAG_KINDS)[number];
import { LENS_LABEL, LEVEL_LABEL } from "@/lib/content/labels";
import { FlagChip } from "@/components/admin/FlagChip";

type Row = { id: string; lens: string; level: string; title: string; item: string; flags: FlagKind[]; warnings: number };

export function PackList({ rows }: { rows: Row[] }) {
  const sp = useSearchParams();
  const router = useRouter();
  const here = usePathname();
  const get = (k: string) => sp.get(k) ?? "";
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp.toString());
    if (v) n.set(k, v);
    else n.delete(k);
    router.replace(`${here}?${n.toString()}`);
  };
  const q = get("q").trim().toLowerCase();
  const flag = get("flag");
  const shown = rows.filter(
    (p) =>
      (!get("lens") || p.lens === get("lens")) &&
      (!get("level") || p.level === get("level")) &&
      (!flag || (flag === "warnings" ? p.warnings > 0 : p.flags.includes(flag as FlagKind))) &&
      (!q || `${p.id} ${p.title} ${p.item}`.toLowerCase().includes(q)),
  );
  const select = "rounded-control border border-line bg-surface px-3 py-2";
  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2">
        <select value={get("lens")} onChange={(e) => set("lens", e.target.value)} className={select} aria-label="Lens">
          <option value="">All lenses</option>
          {LENSES.map((l) => <option key={l} value={l}>{LENS_LABEL[l]}</option>)}
        </select>
        <select value={get("level")} onChange={(e) => set("level", e.target.value)} className={select} aria-label="Level">
          <option value="">All levels</option>
          {LEVELS.map((l) => <option key={l} value={l}>{LEVEL_LABEL[l]}</option>)}
        </select>
        <select value={flag} onChange={(e) => set("flag", e.target.value)} className={select} aria-label="Flag">
          <option value="">Any flag</option>
          {FLAG_KINDS.map((k) => <option key={k} value={k}>{k.replace(/_/g, " ")}</option>)}
          <option value="warnings">has warnings</option>
        </select>
        <input defaultValue={get("q")} onChange={(e) => set("q", e.target.value)} placeholder="Search id or title" className={`${select} min-w-0 flex-1`} aria-label="Search" />
      </div>
      <p className="mb-2 text-[0.85rem] text-ink-muted">{shown.length} shown</p>
      <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
        {shown.map((p) => (
          <li key={p.id}>
            <Link href={`/admin/content/${p.id}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-surface-muted">
              <code className="w-28 shrink-0 text-[0.82rem] text-ink-muted">{p.id}</code>
              <span className="min-w-0 flex-1 font-medium">{p.title}</span>
              <span className="flex flex-wrap gap-1">
                {p.flags.map((f) => <FlagChip key={f} kind={f} />)}
                {p.warnings > 0 && <FlagChip kind="warning" label={`${p.warnings} warning${p.warnings > 1 ? "s" : ""}`} />}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
