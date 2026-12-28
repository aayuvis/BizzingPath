"use client";
import { useEffect, useState } from "react";
import type { LessonPack } from "@/lib/content/schemas";
import { fetchJourneys } from "@/lib/store";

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
