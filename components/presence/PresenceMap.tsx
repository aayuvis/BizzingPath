"use client";
import Link from "next/link";
import { ALL_ITEMS, AXES, type RoleId } from "@/lib/onboarding/config";
import { rungOf } from "@/lib/onboarding/placement";
import { overall } from "@/lib/check";
import { levelNow, type Shape } from "@/lib/presence";
import { useRating } from "@/lib/useRating";
import { useEvidence, useProfile } from "@/lib/profile";
import { usePath } from "@/lib/usePath";
import { buttonClass } from "@/components/ui/Button";

const W = 360;
const H = 316;
const C = { x: W / 2, y: H / 2 };
const R = 104;
const at = (i: number, r: number) => {
  const a = (Math.PI / 3) * i - Math.PI / 2;
  return { x: C.x + r * Math.cos(a), y: C.y + r * Math.sin(a) };
};
const poly = (f: (i: number) => number) => AXES.map((_, i) => { const p = at(i, f(i)); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(" ");

/** Six skills: the dashed outline is where you started, the solid shape is now. */
export function PresenceMap({ start, now }: { start: Shape; now?: Shape }) {
  const cur = now ?? start;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block w-full max-w-[440px]" role="img"
      aria-label={`Presence map. ${AXES.map((a) => `${a.label}: started at ${start[a.id]}${now ? `, now ${now[a.id]}` : ""}`).join("; ")}.`}>
      {[0.25, 0.5, 0.75, 1].map((k) => (
        <polygon key={k} points={poly(() => R * k)} fill="none" stroke="var(--line)" strokeWidth={k === 1 ? 1.5 : 1} />
      ))}
      {AXES.map((a, i) => {
        const p = at(i, R);
        return <line key={a.id} x1={C.x} y1={C.y} x2={p.x} y2={p.y} stroke="var(--line)" />;
      })}
      {now && <polygon points={poly((i) => (R * now[AXES[i].id]) / 100)} fill="var(--accent)" fillOpacity="0.22" stroke="var(--accent)" strokeWidth="3" strokeLinejoin="round" />}
      <polygon points={poly((i) => (R * start[AXES[i].id]) / 100)} fill={now ? "none" : "var(--ink)"} fillOpacity="0.1" stroke="var(--ink)" strokeWidth="2" strokeDasharray="5 4" strokeLinejoin="round" />
      {now && AXES.map((a, i) => { const p = at(i, (R * now[a.id]) / 100); return <circle key={a.id} cx={p.x} cy={p.y} r="4.5" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />; })}
      {AXES.map((a, i) => {
        const p = at(i, R + 14);
        const anchor = i === 0 || i === 3 ? "middle" : i < 3 ? "start" : "end";
        const y = i === 0 ? p.y - 12 : i === 3 ? p.y + 12 : p.y;
        const up = now ? now[a.id] - start[a.id] : 0;
        return (
          <text key={a.id} x={p.x} y={y} textAnchor={anchor} fill="var(--ink-muted)" fontSize="11.5" fontWeight="700" letterSpacing="0.06em">
            {a.label.toUpperCase()}
            <tspan x={i === 0 || i === 3 ? undefined : p.x} dx={i === 0 || i === 3 ? 6 : 0} dy={i === 0 || i === 3 ? 0 : 17} fill="var(--ink)" fontSize="17" fontFamily="var(--font-display)">{cur[a.id]}</tspan>
            {up > 0 && <tspan dx="4" fill="var(--accent)" fontSize="13" fontFamily="var(--font-display)">+{up}</tspan>}
          </text>
        );
      })}
    </svg>
  );
}

const RUNGS = ["Landing", "Contributor", "Career", "Manager", "Executive"];
export const rungName = (rung: number, role: RoleId) => (rung === 3 && role === "director" ? "Director" : RUNGS[rung]);

/**
 * Where you are in your career (the outlined bar), and how much of each level's
 * lessons you have finished (how far each bar is filled). Two different things.
 */
export function LevelLadder({ start, now, role, items }: { start: number; now: number; role: RoleId; items: string[] }) {
  const ev = useEvidence();
  const at = (i: number) => {
    const its = items.filter((id) => id.startsWith(`${i}.`));
    return { n: its.length, done: its.filter((id) => ev[id]?.learned).length };
  };
  return (
    <ol className="flex items-end gap-1.5" aria-label={start === now ? `Your level: ${now}, ${rungName(now, role)}` : `Started at Level ${start}, now Level ${now}`}>
      {RUNGS.map((name, i) => {
        const { n, done } = at(i);
        const you = i === now;
        return (
          <li key={name} className="min-w-0 flex-1 text-center">
            <p className={`tag mb-1.5 h-3 !text-[0.58rem] leading-none !tracking-[0.06em] ${you ? "text-accent" : "text-ink"}`}>{you ? (start === now ? "You" : "Now") : i === start ? "Start" : ""}</p>
            <div className={`relative flex items-end justify-center overflow-hidden rounded-[6px] bg-surface-muted pb-2 ${you ? "ring-2 ring-accent" : i === start ? "outline-2 -outline-offset-2 outline-dashed outline-ink" : ""}`} style={{ height: 40 + i * 14 }}>
              <span aria-hidden className="absolute inset-x-0 bottom-0 bg-accent/40" style={{ height: `${n ? (done / n) * 100 : 0}%` }} />
              <span className={`stat relative text-[1.35rem] ${you ? "text-accent" : "text-ink-muted"}`}>{i}</span>
            </div>
            <p className={`mt-1.5 truncate text-[0.62rem] font-semibold ${you ? "text-ink" : "text-ink-muted"}`}>{you ? rungName(i, role) : name}</p>
            <p className="tnum text-[0.62rem] text-ink-muted">{n ? `${done}/${n}` : "Soon"}</p>
          </li>
        );
      })}
    </ol>
  );
}

/** Start vs now, on Me. */
export function PresencePanel({ items, className = "" }: { items: string[]; className?: string }) {
  const profile = useProfile();
  const ev = useEvidence();
  const rating = useRating(items);
  if (profile === undefined || !rating) return <section className={`min-h-[420px] rounded-card bg-surface ${className}`} aria-busy="true" />;
  const measured = rating.measuredAt !== null;
  if (!profile && !measured)
    return (
      <section className={`rounded-card bg-surface p-5 ${className}`}>
        <h2 className="mb-2 text-[1.7rem]">Where are you today?</h2>
        <p className="mb-5 text-ink-muted">Eight taps. Your level, your map and a path built around what’s in your way.</p>
        <Link href="/start" className={buttonClass("secondary", "w-full")}>Find my start</Link>
      </section>
    );
  const rung = profile ? rungOf(profile.answers, profile.startLevel) : 0;
  const [a, b] = [overall(rating.start), overall(rating.now)];
  return (
    <section className={`rounded-card bg-surface p-5 ${className}`} aria-labelledby="presence">
      <div className="flex items-start justify-between gap-4">
        <h2 id="presence" className="text-[1.7rem]">Your presence</h2>
        <p className="flex items-baseline gap-2">
          <span className="sr-only">Started at {a}, now {b}</span>
          <span aria-hidden className="stat text-[1.5rem] text-ink-muted">{a}</span>
          <span aria-hidden className="text-ink-muted">→</span>
          <span aria-hidden className="stat text-[2.8rem] text-accent">{b}</span>
        </p>
      </div>
      <PresenceMap start={rating.start} now={rating.now} />
      <p className="mb-6 mt-1 flex justify-center gap-5 text-[0.8rem] text-ink-muted">
        <span className="inline-flex items-center gap-2"><span aria-hidden className="w-5 border-t-2 border-dashed border-ink" /> {measured ? "First check" : "Start (estimate)"}</span>
        <span className="inline-flex items-center gap-2"><span aria-hidden className="h-2.5 w-5 rounded-sm border-2 border-accent bg-accent/25" /> Now</span>
      </p>
      <p className="mb-6 text-center text-[0.86rem] text-ink-muted">Your answers and lessons move this. It shows what you’d do, not how your boss sees you.</p>
      {profile && <LevelLadder start={rung} now={Math.max(rung, levelNow(profile.startLevel, ev, items))} role={profile.answers.role} items={items} />}
    </section>
  );
}

/** What finishing this lesson moved, on the lesson's Finish screen. */
export function AxisGain({ itemId }: { itemId: string }) {
  const profile = useProfile();
  const ev = useEvidence();
  const ax = AXES.find((a) => (a.items as readonly string[]).includes(itemId))!;
  const s = profile?.start[ax.id];
  const p = usePath();
  const open = p.ready ? p.path.map((x) => x.itemId) : ALL_ITEMS;
  const now = useRating(open), before = useRating(open, itemId);
  // After a full check, the sub-skill it builds; before one, the skill.
  const sub = now?.subs?.find((x) => x.sub.items.includes(itemId));
  const was = before?.subs?.find((x) => x.sub.id === sub?.sub.id);
  if (sub && sub.now !== null)
    return (
      <div className="rounded-card bg-surface p-5">
        <p className="stat text-[3rem] text-accent">+{Math.round(sub.now - (was?.now ?? sub.now))}</p>
        <p className="tag mt-1">{sub.sub.label}</p>
      </div>
    );
  const n = now && before ? now.now[ax.id] - before.now[ax.id] : 0;
  const gain = s !== undefined && n > 0;
  const all = ax.items.filter((i) => open.includes(i));
  return (
    <div className="rounded-card bg-surface p-5">
      <p className="stat text-[3rem] text-accent">{!gain ? all.filter((i) => ev[i]?.learned).length : `+${n}`}
        {!gain && <span className="text-[1.4rem] text-ink-muted">/{all.length}</span>}
      </p>
      <p className="tag mt-1">{ax.label}</p>
    </div>
  );
}
