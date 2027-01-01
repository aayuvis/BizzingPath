"use client";
/** The full check: one statement a screen, five steps on a scale, kept as you go. Optional, and never sent anywhere. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, X } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { ASKS, canFix, finish, nextAsk, NONE, NOT_YET, SCALE, type Taps } from "@/lib/check";
import { saveCheck } from "@/lib/lesson/state";
import { AXES } from "@/lib/onboarding/config";
import { useCheck } from "@/lib/profile";

const OPTIONS = [...SCALE.map((label, i) => ({ label, v: i })), { label: NONE, v: NOT_YET }];

const NO_TAPS: Taps = {};

export function CheckFlow() {
  const router = useRouter();
  const log = useCheck();
  const [on, setOn] = useState(false);
  const [at, setAt] = useState<number | null>(null); // set by Back; otherwise the first unanswered one
  const [now] = useState(() => Date.now());
  const draft = log?.draft ?? NO_TAPS;
  const first = nextAsk(draft);
  const i = at ?? (first < 0 ? ASKS.length - 1 : first);
  const ask = ASKS[i];

  const tap = useCallback((v: number) => {
    const a = { ...draft, [ask.key]: v };
    const left = nextAsk(a);
    if (left < 0) {
      saveCheck((l) => finish(l, a, Date.now()));
      router.replace("/me/skills");
      return;
    }
    saveCheck((l) => ({ ...l, draft: a }));
    setAt(at !== null && i + 1 < left ? i + 1 : null);
  }, [draft, ask, at, i, router]);
  const back = useCallback(() => (i === 0 ? setOn(false) : setAt(i - 1)), [i]);

  useEffect(() => {
    if (!on) return;
    const key = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (/^[0-5]$/.test(e.key)) tap(n === 0 ? NOT_YET : n - 1);
      else if (e.key === "ArrowLeft") back();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [on, tap, back]);
  useEffect(() => { window.scrollTo(0, 0); }, [i, on]);

  if (!log) return <main className="min-h-dvh" aria-busy="true" />;

  if (!on) {
    const begun = Object.keys(draft).length;
    const fixing = !begun && canFix(log, now);
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-[640px] flex-col px-5 pb-6 pt-[env(safe-area-inset-top)]">
        <header className="flex h-16 items-center justify-end"><Link href="/me" aria-label="Close" className="-mr-2 grid size-11 place-items-center rounded-full text-ink-muted hover:text-ink"><X size={22} aria-hidden /></Link></header>
        <div className="flex flex-1 flex-col justify-center">
          <h1 className="mb-6 text-[3.4rem] !leading-[0.9] lg:text-[4.6rem]">The full check</h1>
          <ul className="mb-8 space-y-4 text-[1.2rem] font-semibold leading-snug">
            <li>{ASKS.length} statements. About seven minutes.</li>
            <li>Think of the last 30 days. Say what happened, not what you meant to do.</li>
            <li className="text-ink-muted">There’s no pass mark. The low ones are where you gain the most.</li>
            <li className="text-ink-muted">Stop any time. Your answers stay on this device.</li>
          </ul>
        </div>
        <button type="button" onClick={() => { if (fixing) saveCheck((l) => ({ ...l, draft: l.checks.at(-1)!.a })); setAt(fixing ? 0 : null); setOn(true); }} className={buttonClass("primary", "w-full")}>
          {begun ? `Carry on from ${first < 0 ? ASKS.length : first + 1}` : fixing ? "Go through my answers" : "Start"}
        </button>
      </main>
    );
  }

  const skill = AXES.find((a) => a.id === ask.sub.axis)!;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[640px] flex-col px-5 pb-6 pt-[env(safe-area-inset-top)]">
      <header className="flex h-16 items-center justify-between">
        <button type="button" onClick={back} aria-label="Back" className="-ml-2 grid size-11 place-items-center rounded-control text-ink-muted hover:text-ink"><ArrowLeft size={22} aria-hidden /></button>
        <Link href="/me" className="flex min-h-11 items-center px-2 text-[0.9rem] font-semibold text-ink-muted hover:text-ink">Finish later</Link>
      </header>
      <div className="mb-8 flex gap-1" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={ASKS.length} aria-valuenow={i + 1}>
        {AXES.map((a) => {
          const own = ASKS.map((x, k) => ({ x, k })).filter(({ x }) => x.sub.axis === a.id);
          const done = own.filter(({ k }) => k < i).length / own.length;
          return <span key={a.id} className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted"><span className="block h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${done * 100}%` }} /></span>;
        })}
      </div>
      <div key={ask.key} className="flex flex-1 flex-col">
        <p className="tag mb-3 text-accent">{skill.label} · {i + 1} of {ASKS.length}</p>
        <h1 className="mb-7 min-h-[7.6rem] !font-sans text-[1.65rem] !font-semibold !normal-case !leading-[1.22] !tracking-normal lg:text-[2.1rem]">{ask.q}</h1>
        <ul className="mt-auto grid gap-2">
          {OPTIONS.map((o) => (
            <li key={o.v}>
              <button type="button" aria-pressed={draft[ask.key] === o.v} onClick={() => tap(o.v)}
                className={`flex min-h-[3.4rem] w-full items-center rounded-card px-5 text-left text-[1.08rem] font-semibold active:bg-accent active:text-accent-ink ${draft[ask.key] === o.v ? "bg-lens-tint ring-2 ring-accent" : o.v === NOT_YET ? "text-ink-muted hover:bg-surface" : "bg-surface hover:bg-surface-muted"}`}>
                {o.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
