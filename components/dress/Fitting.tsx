"use client";
/** Somebody wearing it. Two photographs on one canvas (tools/art/fitting.py): the lower half, and the upper half over it.
 *  A finishing touch (scarf, necklace, bag) is a third, on top. */
import { useEffect, useState } from "react";
import { asset } from "@/lib/base";
import { DRESS } from "@/lib/dress/data";
import type { Extra, Outfit, Who } from "@/lib/dress/guide";

export const halves = (who: Who, o: Outfit, extra?: Extra): string[] => [
  asset(`/dress/fit/${who}-low-${o.top?.whole ? "legs" : o.bottom!.id}-${o.shoes!.id}.webp`),
  asset(`/dress/fit/${who}-up-${o.layer?.id ?? "none"}-${o.top!.id}.webp`),
  ...(extra ? [asset(`/dress/fit/${who}-x-${extra.id}.webp`)] : []),
];
const HALF = "absolute inset-0 h-full w-full object-contain";

/** Small and still: a day of the week. */
export function Dressed({ who, on, extra, alt }: { who: Who; on: Outfit; extra?: Extra; alt: string }) {
  return (
    <span role="img" aria-label={alt} className="relative block aspect-[507/1376] h-full">
      {halves(who, on, extra).map((src) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt="" loading="lazy" className={HALF} />
      ))}
    </span>
  );
}

/** The model on the floor of the room. New clothes come down over the old ones once their pictures are here. */
export function Model({ who, on, extra, room, alt }: { who: Who; on: Outfit; extra?: Extra; room: string; alt: string }) {
  const next = halves(who, on, extra).join("|");
  const [look, setLook] = useState<{ now: string; was?: string }>({ now: next });
  useEffect(() => {
    if (next === look.now) return;
    let here = true;
    const load = (src: string) => { const im = new Image(); im.src = src; return im.decode().catch(() => {}); };
    void Promise.all(next.split("|").map(load)).then(() => { if (here) setLook({ now: next, was: look.now }); });
    return () => { here = false; };
  }, [next, look.now]);
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden bg-night">
      {DRESS.occasions.map((o) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={o.id} src={asset(`/dress/${o.id}-room.webp`)} alt="" loading="lazy" className={`absolute inset-0 h-full w-full scale-110 object-cover blur-[7px] brightness-[.62] transition-opacity duration-700 ${o.id === room ? "opacity-100" : "opacity-0"}`} />
      ))}
      <span aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_45%_at_50%_35%,rgba(255,255,255,.20),transparent)]" />
      <div role="img" aria-label={alt} data-look={look.now} className="absolute -bottom-[2.5%] -top-[1%] inset-x-0">
        <span aria-hidden className="absolute bottom-[3.5%] left-1/2 h-[4%] w-[min(62%,300px)] -translate-x-1/2 rounded-[50%] bg-black/70 blur-md" />
        {look.was && <Pair key={`-${look.now}`} srcs={look.was} className="fit-out" />}
        <Pair key={look.now} srcs={look.now} className={look.was ? "fit-in" : ""} />
        {look.was && <span key={`=${look.now}`} aria-hidden className="fit-line pointer-events-none absolute inset-x-[12%] h-[3px] rounded-full bg-accent shadow-[0_0_24px_6px_rgba(212,255,63,.55)]" />}
      </div>
    </div>
  );
}
const Pair = ({ srcs, className }: { srcs: string; className: string }) => (
  <div className={`absolute inset-0 ${className}`}>
    {srcs.split("|").map((src) => (
      // eslint-disable-next-line @next/next/no-img-element
      <img key={src} src={src} alt="" draggable={false} className={HALF} />
    ))}
  </div>
);
