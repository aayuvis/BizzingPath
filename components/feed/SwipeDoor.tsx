import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { asset } from "@/lib/base";

/** The way into twelve cards. The same door in every tab: only the line and the pictures change. */
export function SwipeDoor({ href, line, photos, className = "" }: { href: string; line: string; photos: [string, string, string]; className?: string }) {
  return (
    <Link href={href} className={`group flex items-center gap-5 overflow-hidden rounded-[26px] bg-accent p-5 text-accent-ink lg:p-7 ${className}`}>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[2.9rem] font-bold uppercase !leading-[0.88] lg:text-[4rem]">Swipe</span>
        <span className="mt-2 block font-semibold leading-snug">{line}</span>
        <span className="mt-4 inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-control bg-night px-5 font-bold text-ink">12 cards<ArrowUp size={18} aria-hidden /></span>
      </span>
      <span aria-hidden className="relative h-[170px] w-[118px] shrink-0 lg:h-[200px] lg:w-[260px]">
        {photos.map((k, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={k} src={asset(k)} alt="" className="absolute inset-y-0 right-0 h-full w-[112px] rounded-[16px] border-4 border-night object-cover transition-transform duration-500 group-hover:-translate-y-1 lg:w-[150px]" style={{ transform: `translateX(${(i - 2) * 14}px) rotate(${(i - 2) * 5}deg)` }} />
        ))}
      </span>
    </Link>
  );
}
