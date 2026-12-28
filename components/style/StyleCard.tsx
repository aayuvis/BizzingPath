"use client";
import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { useKey } from "@/lib/lesson/state";
import { leans } from "@/lib/style";
import { finished, NO_STYLE, type StyleLog } from "@/lib/style-log";

/** On Me, and once on Today a week in: the way to it, or the four words it came to. */
export function StyleCard() {
  const log = useKey<StyleLog>("bp_style", NO_STYLE);
  if (!log) return null;
  const has = finished(log);
  return (
    <section className="rounded-card bg-surface p-5 lg:p-7">
      <h2 className="text-[2.1rem]">Your work style</h2>
      {has ? <ul className="mt-3 flex flex-wrap gap-2">{leans(log.a).map((l) => <li key={l.scale.id} className="rounded-full bg-lens-tint px-4 py-1.5 font-bold">{l.scale[l.side].name}</li>)}</ul> : <p className="mt-2">What are you like to work with? Twenty taps, three minutes.</p>}
      <Link href="/style" className={buttonClass("secondary", "mt-5 w-full")}>{has ? "Open it" : Object.keys(log.a).length ? "Carry on" : "Find out"}</Link>
    </section>
  );
}
