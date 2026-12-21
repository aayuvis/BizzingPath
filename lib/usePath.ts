"use client";
import { useEffect, useState } from "react";
import type { Lens, LessonPack } from "./content/schemas";
import type { Position } from "./sessions/compose";
import { fetchPath, positionIn, useLens, useRawPosition } from "./store";

export type PathState =
  | { ready: false; error?: string }
  | { ready: true; lens: Lens; path: LessonPack[]; at: Position };

/** The user's lens, its path and their place on it — read from the device, loaded once. */
export function usePath(): PathState {
  const lens = useLens();
  const raw = useRawPosition();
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
  if (!loaded || !lens) return { ready: false };
  if ("error" in loaded) return { ready: false, error: loaded.error };
  if (loaded.lens !== lens) return { ready: false };
  return { ready: true, lens, path: loaded.path, at: positionIn(loaded.path, raw) };
}
