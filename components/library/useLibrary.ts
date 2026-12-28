"use client";
import { useMemo } from "react";
import type { Interview } from "@/lib/interview";
import type { HuntLog } from "@/lib/jobs";
import { doneIn, programById } from "@/lib/library";
import { savePlan, useKey, usePlan, type Lessons } from "@/lib/lesson/state";
import { doNext, saveLater } from "@/lib/plan";
import { useLens } from "@/lib/store";

/** What they chose, what is done, and whose lessons to open. Null until the device is read. */
export function useLibrary() {
  const plan = usePlan(), lens = useLens();
  const lessons = useKey<Lessons>("bp_lessons", {}), watched = useKey<string[]>("bp_watched", []), toons = useKey<Record<string, number>>("bp_toons", {});
  const jobs = useKey<HuntLog>("bp_jobs", []), interview = useKey<Interview | null>("bp_interview", null);
  return useMemo(() => {
    if (!plan || !lens || !lessons || !watched || !toons || !jobs) return null;
    const done = doneIn({ lessons, watched, toons, jobs, interview: interview?.done ?? [] });
    const over = (id: string | null) => { const p = programById(id); return !!p && p.sessions.every(done); };
    return {
      plan, lens, done, over, interview,
      next: (ref: string) => savePlan((p) => doNext(p, ref, ref.startsWith("p:") && over(p.on))),
      later: (ref: string) => savePlan((p) => saveLater(p, ref)),
    };
  }, [plan, lens, lessons, watched, toons, jobs, interview]);
}
