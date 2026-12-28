"use client";
import { useMemo } from "react";
import { rate, type Rating } from "./check";
import { ALL_ITEMS, type AxisId } from "./onboarding/config";
import { rungOf } from "./onboarding/placement";
import { recordsBefore, topFor, type Records } from "./presence";
import { useCheck, useProfile, useRecords } from "./profile";

import { withLesson, withVideo } from "./score";
import { useKey } from "./lesson/state";
import type { Answers } from "./skills";
import { dayStart } from "./today";

/** The rating on every screen that shows one. `without`: as if this lesson had not been done (what it moved). `before`: as it stood when that day began. */
export function useRating(open: string[] = ALL_ITEMS, without?: string, before?: number): Rating | null {
  const profile = useProfile();
  const log = useCheck();
  const records = useRecords();
  const answers = useKey<Answers>("bp_answers", NO);
  return useMemo(() => {
    if (profile === undefined || !log || !answers) return null;
    const drop = <T,>(r: Record<string, T>) => Object.fromEntries(Object.entries(r).filter(([id]) => id.split("-")[2] !== without));
    const then = before === undefined ? null : dayStart(before);
    const kept: Records = without ? { ...records, lessons: drop(records.lessons), challenges: drop(records.challenges), checks: drop(records.checks) } : records;
    const r = then === null ? kept : recordsBefore(kept, then);
    return rate({ estimate: profile?.start ?? null, log: then === null ? log : { ...log, checks: log.checks.filter((c) => c.at < then) }, records: r, answers, before, open, top: topFor(profile ? rungOf(profile.answers, profile.startLevel) : 4) });
  }, [profile, log, records, answers, open, without, before]);
}

/** What a skill would gain from one more lesson or video, by the same sums. */
export function useLift(open: string[]): ((ref: string, ax: AxisId) => number) | null {
  const profile = useProfile(), log = useCheck(), records = useRecords(), answers = useKey<Answers>("bp_answers", NO);
  return useMemo(() => {
    if (profile === undefined || !log || !answers) return null;
    const as = (r: Records) => rate({ estimate: profile?.start ?? null, log, records: r, answers, open, top: topFor(profile ? rungOf(profile.answers, profile.startLevel) : 4) }).now;
    const now = as(records), later = Number.MAX_SAFE_INTEGER;
    return (ref, ax) => as(ref.startsWith("v:") ? withVideo(records, ref.slice(2), later) : withLesson(records, ref, later))[ax] - now[ax];
  }, [profile, log, records, answers, open]);
}
const NO: Answers = {};
