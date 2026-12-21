import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { asset } from "@/lib/base";

/**
 * A midnight band with an optional photograph behind it (public/art/<photo>.webp).
 * Until the photo exists the band stands on its own — nothing waits on an image.
 */
export function Hero({ photo, children, alt = "" }: { photo?: string; children: ReactNode; alt?: string }) {
  const src = photo && existsSync(join(process.cwd(), "public/art", `${photo}.webp`)) ? asset(`/art/${photo}.webp`) : null;
  return (
    <section className="relative isolate overflow-hidden bg-night text-[#E8EDF6]">
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60" />
      )}
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0A1630] via-[#0A1630]/85 to-[#0A1630]/30" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-px bg-[#C9A45E]/60" />
      <div className="mx-auto w-full max-w-[720px] px-5 py-8 lg:py-12">{children}</div>
    </section>
  );
}
