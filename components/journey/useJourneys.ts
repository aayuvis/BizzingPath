"use client";
import { useEffect, useState } from "react";
import type { LessonPack } from "@/lib/content/schemas";
import { useKey, type Lessons } from "@/lib/lesson/state";
import { fetchJourneys } from "@/lib/store";

/** The journeys on this person's plan. Null until the device is read. */
export const useAdded = () => useKey<string[]>("bp_journeys", []);

/** Is this pack finished? */
export function useDone() {
  const lessons = useKey<Lessons>("bp_lessons", {}) ?? {};
  return (packId: string) => !!lessons[packId]?.completedAt;
}

/** The journey lessons, fetched only when something on the screen needs one. */
export function useJourneyPacks(need: boolean): LessonPack[] {
  const [packs, setPacks] = useState<LessonPack[]>([]);
  useEffect(() => {
    if (!need) return;
    let live = true;
    fetchJourneys().then((p) => live && setPacks(p), () => {}); // offline: the rest of the screen still works
    return () => void (live = false);
  }, [need]);
  return packs;
}
