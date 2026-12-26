"use client";
import Link from "next/link";
import { Car, Coffee, Mic, Timer, type LucideIcon } from "lucide-react";
import type { LessonPack } from "@/lib/content/schemas";
import { useKey } from "@/lib/lesson/state";
import { driveQueue } from "@/lib/sessions/advance";
import { compose, MOMENT_META, MOMENTS, type Moment, type Session } from "@/lib/sessions/compose";
import { buildScript, scriptSeconds } from "@/lib/sessions/drive";
import type { Position } from "@/lib/sessions/compose";

const ICON: Partial<Record<Moment, LucideIcon>> = { two: Timer, coffee: Coffee, drive: Car, evening: Mic };
const mins = (s: number) => Math.max(1, Math.ceil(s / 60));

/** The next lessons, cut to the minutes someone has. */
export function Minutes({ path, at, day }: { path: LessonPack[]; at: Position; day: number }) {
  const heard = useKey<string[]>("bp_heard", []) ?? [];
  const queue = driveQueue(path, at, heard);
  const byId = Object.fromEntries(path.map((p) => [p.id, p]));
  const secs = (m: Moment) => {
    const ss: Session = m === "drive" ? compose(m, queue, { packId: queue[0].id, cardsDone: 0, quizDone: 0 }, day) : compose(m, path, at, day);
    return m === "drive" ? scriptSeconds(buildScript(ss, byId)) : ss.seconds;
  };

  return (
    <section aria-labelledby="moments">
      <h2 id="moments" className="mb-3 text-[1.7rem]">Got a minute?</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {MOMENTS.filter((m) => m !== "commute").map((m) => {
          const Icon = ICON[m] ?? Timer;
          return (
            <li key={m} className="min-w-0">
              <Link href={`/session/${m}`} className="flex h-full min-h-[124px] flex-col justify-between rounded-card bg-surface p-4 hover:bg-surface-muted">
                <span className="flex items-start justify-between">
                  <span className="stat text-[2.5rem]">{mins(secs(m))}<span className="ml-1 text-[1rem] text-ink-muted">min</span></span>
                  <Icon size={20} aria-hidden className="mt-1 text-accent" />
                </span>
                <span className="text-[0.95rem] font-semibold leading-tight">{MOMENT_META[m].label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
