import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { TOOLS } from "@/lib/tools";

/** The door to the tools. */
export function ToolsCard({ className = "" }: { className?: string }) {
  return (
    <Link href="/tools" className={`flex min-h-[132px] items-center justify-between gap-4 rounded-card bg-surface p-5 hover:bg-surface-muted ${className}`}>
      <span>
        <span className="block font-display text-[1.7rem] font-bold uppercase leading-[0.95]">Tools</span>
        <span className="mt-2 block text-[0.92rem] text-ink-muted">What they said, decoded. What to say next. A page to fill in.</span>
      </span>
      <span className="flex items-center gap-2"><span className="stat text-[2.6rem] text-accent">{TOOLS.length}</span><ChevronRight size={20} aria-hidden className="text-ink-muted" /></span>
    </Link>
  );
}
