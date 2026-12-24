import Link from "next/link";
import { ChevronRight, Wrench } from "lucide-react";
import { toolsFor } from "@/lib/tools";

/** The tools this lesson talks about, where it asks you to use them. */
export function ToolLinks({ itemId }: { itemId: string }) {
  const tools = toolsFor(itemId).slice(0, 3);
  if (!tools.length) return null;
  return (
    <ul className="mt-5 space-y-2" aria-label="Tools for this lesson">
      {tools.map((t) => (
        <li key={t.id}>
          <Link href={`/tools/${t.id}`} className="flex min-h-14 items-center gap-3 rounded-card bg-surface-muted px-4 py-3 font-semibold hover:bg-line">
            <Wrench size={18} aria-hidden className="shrink-0 text-accent" />
            <span className="min-w-0 flex-1">{t.title}</span>
            <ChevronRight size={18} aria-hidden className="shrink-0 text-ink-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
