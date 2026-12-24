"use client";
/** The detailed profile: what the full check said, sub-skill by sub-skill, what has moved since, and what to do next. */
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Play } from "lucide-react";
import { Card } from "@/components/shell/Page";
import { buttonClass } from "@/components/ui/Button";
import { canFix, gapOf, isDue, lessonFor, nextDue, overall, rough, strongest, weakest, type SubRating } from "@/lib/check";
import { useKey, type Lessons } from "@/lib/lesson/state";
import { AXES } from "@/lib/onboarding/config";
import { rungOf } from "@/lib/onboarding/placement";
import { topFor } from "@/lib/presence";
import { putFirst, useCheck, useEvidence, useProfile } from "@/lib/profile";
import { usePath } from "@/lib/usePath";
import { useRating } from "@/lib/useRating";
import { videosFor } from "@/lib/watch";

export const dayOf = (t: number) => new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const r = Math.round;
const NOTE = { "not-landing": "You do it. People aren’t noticing it yet.", "better-than-you-think": "You’re better at this than you think." } as const;
export interface VideoCard { id: string; title: string; poster: string; dur: number }

export function Skills({ videos }: { videos: VideoCard[] }) {
  const s = usePath();
  const log = useCheck();
  const profile = useProfile();
  const ev = useEvidence();
  const lessons = useKey<Lessons>("bp_lessons", {});
  const watched = useKey<string[]>("bp_watched", []) ?? [];
  const toons = useKey<Record<string, number>>("bp_toons", {}) ?? {};
  const open = s.ready ? s.path.map((p) => p.itemId) : [];
  const rating = useRating(open);
  const [now] = useState(() => Date.now());
  const [put, setPut] = useState(false);
  if (!s.ready || !log || !rating || profile === undefined || !lessons) return <div className="min-h-[80dvh]" aria-busy="true" />;
  if (!rating.subs)
    return (
      <Card className="max-w-[560px]">
        <p className="mb-5 text-[1.15rem] font-semibold">Take the full check to see your 26 skills, one by one.</p>
        <Link href="/check" className={buttonClass("primary", "w-full")}>Start</Link>
      </Card>
    );

  const { subs, start, now: cur } = rating;
  const [a, b] = [overall(start), overall(cur)];
  const top = topFor(profile ? rungOf(profile.answers, profile.startLevel) : 4);
  const packOf = (item: string) => s.path.find((p) => p.itemId === item);
  const low = weakest(subs).map((x) => {
    const item = lessonFor(x.sub, ev, open, top);
    const clips = x.sub.items.flatMap((i) => videosFor(i, videos));
    return { ...x, pack: item ? packOf(item) : undefined, video: clips.find((v) => !watched.includes(v.id) && !toons[v.id]) ?? clips[0] };
  });
  const plan = low.filter((x, i) => x.pack && low.findIndex((y) => y.pack?.id === x.pack!.id) === i);
  const prog = lessons[s.at.packId];
  const begun = !!prog && !prog.done && prog.step > 0;
  const thin = rough(log.checks.at(-1)!.a);
  const due = nextDue(log)!;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
      <div className="flex min-w-0 flex-col gap-4">
        <Card>
          <p className="tag mb-1">Overall</p>
          <p className="flex items-baseline gap-3">
            <span className="stat text-[5rem] text-accent" aria-label={`Overall ${b} of 100`}>{b}</span>
            {b !== a && <span className="font-semibold text-ink-muted">{a} on {dayOf(log.checks[0].at)}</span>}
          </p>
          {thin && <p className="mt-2 font-semibold">{thin === "same" ? "You tapped nearly the same answer every time, so this is a rough picture." : "Half of it hasn’t come up yet, so this is a rough picture."}</p>}
          <dl className="mt-4 grid grid-cols-2 gap-4 border-t border-line pt-4">
            <div><dt className="tag mb-2">Strongest</dt>{strongest(subs).map((x) => <dd key={x.sub.id} className="mb-1.5 font-semibold leading-snug">{x.sub.label}</dd>)}</div>
            <div><dt className="tag mb-2 text-accent">Work on</dt>{low.map((x) => <dd key={x.sub.id} className="mb-1.5 font-semibold leading-snug">{x.sub.label}</dd>)}</div>
          </dl>
        </Card>
        <section aria-labelledby="next">
          <h2 id="next" className="mb-3 mt-3 text-[1.7rem]">Do these next</h2>
          <ul className="space-y-2.5">
            {low.map(({ sub, pack, video }) => (
              <li key={sub.id} className="rounded-card bg-surface p-4">
                <p className="tag mb-2 text-accent">{sub.label}</p>
                {pack && <Link href={`/lesson/${pack.id}`} className="flex min-h-11 items-center font-display text-[1.35rem] font-bold uppercase leading-none underline-offset-4 hover:underline">{pack.title}</Link>}
                {video && <Link href={`/watch?film=${video.id}`} className="flex min-h-11 items-center gap-2.5 font-semibold text-ink-muted hover:text-ink"><Play size={16} fill="currentColor" className="shrink-0 text-accent" aria-hidden />{video.title} · {Math.max(1, r(video.dur / 60))} min</Link>}
              </li>
            ))}
          </ul>
          {profile && plan.length > 0 && (
            <button type="button" disabled={put} onClick={() => { putFirst(profile, plan.map((x) => ({ id: x.pack!.itemId, why: `From your check: ${x.sub.label.toLowerCase()}` })), (i) => packOf(i)?.id, begun); setPut(true); }} className={buttonClass("primary", "mt-3 w-full")}>
              {put ? "They’re next on your path" : plan.length === 1 ? "Put it next on my path" : "Put these next on my path"}
            </button>
          )}
        </section>
        <Card>
          <h2 className="mb-2 text-[1.7rem]">Your checks</h2>
          <ul className="mb-4 divide-y divide-line">
            {log.checks.map((c, i) => <li key={c.at} className="flex justify-between py-2"><span>{i ? `Check ${i + 1}` : "First check"}</span><span className="text-ink-muted">{dayOf(c.at)}</span></li>)}
            <li className="flex justify-between py-2"><span>Next one</span><span className="font-semibold">{isDue(log, now) ? "Ready now" : dayOf(due)}</span></li>
          </ul>
          {isDue(log, now) ? <Link href="/check" className={buttonClass("primary", "w-full")}>Take it again</Link> : canFix(log, now) ? <Link href="/check" className={buttonClass("secondary", "w-full")}>Fix an answer</Link> : null}
          <p className="mt-4 text-[0.92rem] text-ink-muted">Between checks, finished lessons move your rating, and using them at work moves it more. Videos add a little. Your next check resets it to what really happens.</p>
        </Card>
      </div>
      <section aria-label="Every skill" className="flex min-w-0 flex-col gap-3">
        {AXES.map((ax) => (
          <details key={ax.id} open className="group rounded-card bg-surface">
            <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 px-5 [&::-webkit-details-marker]:hidden">
              <span className="flex-1 font-display text-[1.5rem] font-bold uppercase">{ax.label}</span>
              <span className="stat text-[1.9rem] text-accent">{cur[ax.id]}</span>
              <ChevronDown aria-hidden size={20} className="transition-transform group-open:rotate-180" />
            </summary>
            <ul className="space-y-5 px-5 pb-5 pt-1">{subs.filter((x) => x.sub.axis === ax.id).map((x) => <Row key={x.sub.id} x={x} />)}</ul>
          </details>
        ))}
        <p className="text-[0.9rem] text-ink-muted">This is your own view of the last 30 days, not a test result. It’s for you, not for hiring or reviews.</p>
      </section>
    </div>
  );
}

function Row({ x }: { x: SubRating }) {
  if (x.now === null) return <li className="flex justify-between gap-3 text-ink-muted"><span className="font-semibold">{x.sub.label}</span><span>Hasn’t come up</span></li>;
  const g = gapOf(x);
  return (
    <li>
      <p className="mb-2 flex items-baseline justify-between gap-3">
        <span className="font-semibold leading-snug">{x.sub.label}</span>
        <span className="stat shrink-0 text-[1.25rem]">{r(x.now)}{r(x.up) > 0 && <span className="ml-1.5 text-[0.95rem] text-accent">+{r(x.up)}</span>}</span>
      </p>
      <span role="img" aria-label={`${x.sub.label}: ${r(x.now)} of 100${x.first !== null && r(x.first) !== r(x.now) ? `, first check ${r(x.first)}` : ""}`} className="relative block h-2.5 rounded-full bg-surface-muted">
        <span className="absolute inset-y-0 left-0 rounded-full bg-accent/45" style={{ width: `${x.now}%` }} />
        <span className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${x.said}%` }} />
        <span aria-hidden className="absolute -inset-y-1 w-[3px] -translate-x-1/2 rounded-full bg-ink" style={{ left: `${x.first}%` }} />
      </span>
      {g && <p className="mt-2 text-[0.92rem] text-ink-muted">{NOTE[g]}</p>}
    </li>
  );
}
