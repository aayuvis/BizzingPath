"use client";
import { useMemo } from "react";
import { rate, type Rating } from "./check";
import { ALL_ITEMS } from "./onboarding/config";
import { rungOf } from "./onboarding/placement";
import { recordsBefore, topFor, type Records } from "./presence";
import { useCheck, useProfile, useRecords } from "./profile";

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
const NO: Answers = {};
