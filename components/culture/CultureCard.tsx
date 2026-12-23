import Link from "next/link";
import { asset } from "@/lib/base";

/** The way in to the sayings, the small talk, the sports and the shows. */
export function CultureCard() {
  return (
    <Link href="/reference" className="group relative isolate flex min-h-[230px] flex-col justify-end overflow-hidden rounded-card bg-surface p-5 lg:p-7">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("/art/culture-sayings.webp")} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/60 to-transparent" />
      <span className="font-display text-[1.9rem] font-bold uppercase leading-[0.95]">Get the reference</span>
      <span className="mt-1.5 text-[0.98rem]">Office sayings, small talk, sports, movies</span>
    </Link>
  );
}
