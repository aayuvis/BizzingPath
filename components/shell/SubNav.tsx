import Link from "next/link";

export const subChip = (on: boolean) => `grid min-h-11 shrink-0 place-items-center rounded-control px-4 text-[0.95rem] font-bold ${on ? "bg-ink text-bg" : "bg-surface-muted hover:bg-line"}`;
export const subRow = "no-bar -mx-5 mb-5 flex gap-1.5 overflow-x-auto px-5 lg:mx-0 lg:gap-2 lg:px-0";

/** The row under a tab's name: its sections, each with an address of its own. */
export function SubNav({ label, items, at }: { label: string; items: readonly (readonly [string, string])[]; at: string }) {
  return (
    <nav aria-label={label} className={subRow}>
      {items.map(([href, name]) => <Link key={href} href={href} aria-current={href === at ? "page" : undefined} className={subChip(href === at)}>{name}</Link>)}
    </nav>
  );
}
