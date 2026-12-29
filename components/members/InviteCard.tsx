"use client";
import Image from "next/image";
import { Compass, MessagesSquare, Mic, TrendingUp, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Brand } from "@/components/brand/Mark";
import { ButtonLink } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { count } from "@/lib/count";
import { plans, saved } from "@/lib/members/client";
import { PITCH } from "@/lib/members/pitch";
import { money, TRIAL_DAYS, type Prices } from "@/lib/members/plans";

const ICON = { mic: Mic, talk: MessagesSquare, map: Compass, up: TrendingUp } as const;

export function InviteCard({ path, onClose }: { path: string; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const [prices, setPrices] = useState<Prices | null>(null);
  const [member] = useState(() => saved()?.member);
  const free = !member || member.trial;
  useEffect(() => {
    const d = box.current!;
    d.showModal(); // the browser keeps focus inside, and Escape closes it
    d.focus(); // on the card, not a ring around the X
    count(["open", "invite"]);
    plans().then(setPrices, () => {}); // without them the card still says what it is
    const was = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = was; d.close(); };
  }, []);
  const to = `/join?to=${encodeURIComponent(path)}`;
  const cost = prices && `${money(prices.monthly)} a month or ${money(prices.yearly)} a year`;
  return (
    <dialog ref={box} tabIndex={-1} aria-labelledby="invite-title" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === box.current) onClose(); }}
      className="rise mx-auto mb-0 mt-auto max-h-[94dvh] w-full max-w-[560px] overflow-hidden !rounded-b-none !rounded-t-[26px] bg-surface p-0 text-ink shadow-2xl !outline-none backdrop:bg-black/75 backdrop:backdrop-blur-sm lg:my-auto lg:max-w-[980px] lg:!rounded-[26px]">
      <div className="flex max-h-[94dvh] flex-col lg:grid lg:max-h-[min(88dvh,640px)] lg:grid-cols-[0.85fr_1fr] lg:grid-rows-[minmax(0,1fr)_auto]">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-20 grid size-12 place-items-center rounded-full bg-black/60 text-white"><X size={22} aria-hidden /></button>
        <div className="min-h-0 flex-1 overflow-y-auto lg:contents">
          <div className="relative isolate flex min-h-[190px] flex-col justify-end overflow-hidden px-5 pb-3 pt-24 max-lg:[@media(max-height:720px)]:pt-14 lg:row-span-2 lg:min-h-0 lg:p-8">
            <Image src={asset("/art/photo-l1.webp")} alt="" fill unoptimized sizes="980px" className="drift -z-20 object-cover object-[38%_12%] lg:object-[38%_20%]" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-surface via-surface/70 to-transparent" />
            <div className="absolute left-8 top-8 hidden lg:block"><Brand size={24} /></div>
            <h2 id="invite-title" className="text-balance text-[2.1rem] max-lg:[@media(max-height:720px)]:text-[1.8rem] !leading-[0.92] lg:text-[3.6rem]">{PITCH.title}</h2>
            <p className="mt-2 text-[0.95rem] leading-snug lg:mt-3 lg:text-[1.1rem]">{PITCH.line}</p>
          </div>
          <div className="px-5 pb-3 pt-1 lg:min-h-0 lg:overflow-y-auto lg:px-8 lg:pb-5 lg:pt-16">
            <ul className="flex flex-col gap-2.5 max-lg:[@media(max-height:720px)]:gap-2 lg:gap-6">
              {PITCH.points.map((p) => {
                const Icon = ICON[p.icon];
                return (
                  <li key={p.title} className="flex items-center gap-3 lg:gap-4">
                    <span className="grid size-11 shrink-0 max-lg:[@media(max-height:720px)]:size-8 place-items-center rounded-control bg-lens-tint text-accent"><Icon size={22} aria-hidden /></span>
                    <span className="min-w-0"><b className="block text-[1.05rem] leading-snug">{p.title}</b><span className="block text-[0.9rem] leading-snug max-lg:[@media(max-height:720px)]:hidden lg:mt-0.5 lg:text-[1rem] text-ink-muted">{p.text}</span></span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <div className="border-t border-line bg-surface px-5 pb-[max(env(safe-area-inset-bottom),6px)] pt-3 lg:col-start-2 lg:row-start-2 lg:px-8 lg:pb-4">
          {(free || cost) && <p className="text-[0.98rem] font-bold leading-snug tracking-tight lg:text-[1.05rem]">{free ? `${TRIAL_DAYS} days free${cost ? `, then ${cost}.` : "."}` : `${cost}.`}</p>}
          <p className="mt-1 text-[0.86rem] leading-snug text-ink-muted">{prices && prices.monthly <= 1000 ? `${PITCH.worth} ` : ""}{PITCH.safe}</p>
          <ButtonLink href={to} onClick={() => count(["done", "invite"])} className="mt-3 min-h-14 w-full">{free ? `Start ${TRIAL_DAYS} days free` : member?.status === "ended" ? "Join again" : "Choose a plan"}</ButtonLink>
          <div className="mt-1 flex justify-between text-[0.95rem]">
            {member ? <span /> : <ButtonLink href={`${to}&in=1`} variant="ghost" className="!px-1">I’m a member</ButtonLink>}
            <button type="button" onClick={onClose} className="min-h-12 px-1 text-ink-muted underline-offset-4 hover:underline">Not now</button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
