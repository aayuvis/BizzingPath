"use client";
import { useEffect, useMemo, useState } from "react";
import type { Lens, LessonPack } from "./content/schemas";
import type { Position } from "./sessions/compose";
import { itemOf, useKey, type Lessons } from "./lesson/state";
import { useMigration, useProfile } from "./profile";
import { fetchPath, positionIn, useLens, useRawPosition } from "./store";

export type PathState =
  | { ready: false; error?: string }
  | { ready: true; lens: Lens; path: LessonPack[]; at: Position };

/**
 * The user's lens, their curriculum (the path in their plan's order) and their place
 * on it. A place on a finished lesson moves to the next unfinished one.
 */
export function usePath(): PathState {
  useMigration();
  const lens = useLens();
  const raw = useRawPosition();
  const profile = useProfile();
  const lessons = useKey<Lessons>("bp_lessons", {});
  const [loaded, setLoaded] = useState<{ lens: Lens; path: LessonPack[] } | { error: string } | null>(null);
  useEffect(() => {
    if (!lens) return;
    let live = true;
    fetchPath(lens).then(
      (path) => live && setLoaded({ lens, path }),
      (e: Error) => live && setLoaded({ error: e.message }),
    );
    return () => {
      live = false;
    };
  }, [lens]);
  return useMemo<PathState>(() => {
    if (!loaded || !lens || profile === undefined || !lessons) return { ready: false };
    if ("error" in loaded) return { ready: false, error: loaded.error };
    if (loaded.lens !== lens) return { ready: false };
    const rank = (p: LessonPack) => {
      const i = profile?.order.indexOf(p.itemId) ?? -1;
      return i < 0 ? 999 : i;
    };
    const path = profile ? [...loaded.path].sort((a, b) => rank(a) - rank(b)) : loaded.path;
    const learned = new Set(Object.entries(lessons).filter(([, l]) => l.completedAt).map(([id]) => itemOf(id)));
    let at = positionIn(path, raw);
    const i = path.findIndex((p) => p.id === at.packId);
    if (learned.has(path[i].itemId)) {
      const nxt = [...path.slice(i + 1), ...path.slice(0, i)].find((p) => !learned.has(p.itemId));
      if (nxt) at = { packId: nxt.id, cardsDone: 0, quizDone: 0 };
    }
    return { ready: true, lens, path, at };
  }, [loaded, lens, profile, lessons, raw]);
}
