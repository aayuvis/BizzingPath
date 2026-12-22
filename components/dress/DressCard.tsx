import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { asset } from "@/lib/base";

/** The door to Dress Sharp: one person, dressed three ways. */
export function DressCard({ className = "" }: { className?: string }) {
  return (
    <Link href="/dress" className={`flex min-h-[132px] items-stretch gap-4 overflow-hidden rounded-card bg-surface pr-5 hover:bg-surface-muted ${className}`}>
      <span className="flex w-[46%] max-w-[230px] shrink-0 gap-0.5">
        {["under", "a", "over"].map((k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={k} src={asset(`/dress/first-${k}.webp`)} alt="" loading="lazy" className={`h-full min-h-[132px] w-1/3 object-cover object-[50%_30%] ${k === "a" ? "" : "opacity-45"}`} />
        ))}
      </span>
      <span className="flex min-w-0 flex-1 items-center justify-between gap-2 py-5">
        <span className="font-display text-[1.7rem] font-bold uppercase leading-[0.95]">Dress sharp</span>
        <ChevronRight size={20} aria-hidden className="shrink-0 text-ink-muted" />
      </span>
    </Link>
  );
}
