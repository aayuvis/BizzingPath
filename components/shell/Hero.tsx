import { existsSync } from "node:fs";
import { join } from "node:path";
import { asset } from "@/lib/base";

/** A photograph that fades into the page; the words sit in the dark part. */
export function Photo({ name, className = "" }: { name: string; className?: string }) {
  if (!existsSync(join(process.cwd(), "public/art", `${name}.webp`))) return null;
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset(`/art/${name}.webp`)} alt="" className={`absolute inset-0 -z-10 h-full w-full object-cover ${className}`} />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#141619] via-[#141619]/85 to-[#141619]/20" />
    </>
  );
}
