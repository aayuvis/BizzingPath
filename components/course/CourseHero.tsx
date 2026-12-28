"use client";
/** A daily course, the first thing on its page: today's day and one button. */
import { Check } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { COURSES, MINUTES, nextDay, type CourseId } from "@/lib/course";

export function CourseHero({ id, done, today, photo, open }: { id: CourseId; done: Record<string, number>; today: number; photo: React.ReactNode; open: (day: string) => void }) {
  const c = COURSES[id], ids = c.days.map((d) => d.id), next = nextDay(ids, done), n = ids.filter((x) => done[x] !== undefined).length;
  const at = c.days.findIndex((d) => d.id === (next ?? ids[0])), didToday = Object.values(done).includes(today);
  return (
    <section aria-label={c.title} className="relative isolate flex min-h-[540px] flex-col justify-end overflow-hidden rounded-[26px] bg-surface p-5 lg:min-h-[460px] lg:p-8">
      {photo}
      <p className="tag mb-2 text-accent">{next ? `Day ${at + 1} of ${ids.length}` : `All ${ids.length} days done`}{didToday && next ? " · today is done" : ""}</p>
      <h2 className="text-[3.1rem] !leading-[0.9] lg:max-w-[60%] lg:text-[4.4rem]">{c.title}</h2>
      <p className="mt-3 text-[1.1rem] lg:max-w-[52%]">{n === 0 ? c.line : <>{next ? "Next: " : "Again: "}<b>{c.days[at].title}</b></>}</p>
      <div role="progressbar" aria-label="Days done" aria-valuemin={0} aria-valuemax={ids.length} aria-valuenow={n} className="mt-5 flex gap-[3px]">{c.days.map((d) => <span key={d.id} className={`h-1.5 flex-1 rounded-full ${done[d.id] !== undefined ? "bg-accent" : d.id === next ? "bg-ink" : "bg-line"}`} />)}</div>
      <button type="button" onClick={() => open(c.days[at].id)} className={buttonClass("primary", "mt-5 min-h-16 w-full lg:w-auto lg:min-w-[320px] lg:self-start")}>{n === 0 ? "Start day 1" : next ? `Day ${at + 1}` : "Start again"} · {MINUTES} min</button>
    </section>
  );
}

/** Every day, any of them open. */
export function CourseDays({ id, done, open }: { id: CourseId; done: Record<string, number>; open: (day: string) => void }) {
  const c = COURSES[id], next = nextDay(c.days.map((d) => d.id), done);
  return (
    <section aria-label="All 30 days" className="mt-9">
      <h2 className="mb-3 text-[1.7rem]">All {c.days.length} days</h2>
      <ol className="grid gap-2 lg:grid-cols-2">
        {c.days.map((d, i) => (
          <li key={d.id}>
            <button type="button" onClick={() => open(d.id)} className={`flex min-h-16 w-full items-center gap-4 rounded-card px-4 py-2.5 text-left ${d.id === next ? "bg-lens-tint" : "bg-surface hover:bg-surface-muted"}`}>
              <span aria-hidden className={`stat grid size-10 shrink-0 place-items-center rounded-full text-[1.25rem] ${done[d.id] !== undefined ? "bg-accent text-accent-ink" : "bg-surface-muted"}`}>{done[d.id] !== undefined ? <Check size={19} /> : i + 1}</span>
              <span className="min-w-0 flex-1 text-[1.08rem] font-semibold leading-snug">{d.title}{done[d.id] !== undefined && <span className="sr-only">, done</span>}</span>
              {d.set && <span className="shrink-0 text-[0.88rem] text-ink-muted">{d.set}</span>}
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
