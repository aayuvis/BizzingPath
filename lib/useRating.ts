"use client";
import { useMemo } from "react";
import { rate, type Rating } from "./check";
import { ALL_ITEMS } from "./onboarding/config";
import { rungOf } from "./onboarding/placement";
import { topFor, type Records } from "./presence";
import { useCheck, useProfile, useRecords } from "./profile";

/** The rating on every screen that shows one. `without`: as if this lesson had not been done (what it moved). */
export function useRating(open: string[] = ALL_ITEMS, without?: string): Rating | null {
  const profile = useProfile();
  const log = useCheck();
  const records = useRecords();
  return useMemo(() => {
    if (profile === undefined || !log) return null;
    const drop = <T,>(r: Record<string, T>) => Object.fromEntries(Object.entries(r).filter(([id]) => id.split("-")[2] !== without));
    const r: Records = without ? { ...records, lessons: drop(records.lessons), challenges: drop(records.challenges), checks: drop(records.checks) } : records;
    return rate({ estimate: profile?.start ?? null, log, records: r, open, top: topFor(profile ? rungOf(profile.answers, profile.startLevel) : 4) });
  }, [profile, log, records, open, without]);
}
