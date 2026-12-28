"use client";
import { useMemo } from "react";
import { NO_ENTRIES, type Entry } from "./coach/moments";
import type { Interview } from "./interview";
import { useKey, type Challenge } from "./lesson/state";
import { repsOf, type Rep, type Tap } from "./reps";
import { NO_LOOP, type Loop } from "./skills";

const NO_TAPS: Tap[] = [], NO: Record<string, Challenge> = {};
/** Every rep this device knows of, newest first; null until it has looked. */
export function useReps(): Rep[] | null {
  const taps = useKey<Tap[]>("bp_reps", NO_TAPS), moments = useKey<Entry[]>("bp_moments", NO_ENTRIES), loop = useKey<Loop>("bp_loop", NO_LOOP);
  const challenges = useKey<Record<string, Challenge>>("bp_challenges", NO), interview = useKey<Interview | null>("bp_interview", null);
  return useMemo(() => (taps && moments && loop && challenges ? repsOf({ taps, moments, loop, challenges, interview }) : null), [taps, moments, loop, challenges, interview]);
}
