import Link from "next/link";
import { asset } from "@/lib/base";

/** The way in to the map. */
export function UsaCard() {
  return (
    <Link href="/usa" className="group relative flex min-h-[230px] flex-col justify-end overflow-hidden rounded-card bg-surface p-5 hover:bg-surface-muted lg:p-7">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("/art/usa.svg")} alt="" loading="lazy" className="absolute right-3 top-4 w-[66%] max-w-[270px] transition-transform duration-500 group-hover:scale-105" />
      <span className="relative font-display text-[1.9rem] font-bold uppercase leading-[0.95]">Understand<br />the US</span>
    </Link>
  );
}
