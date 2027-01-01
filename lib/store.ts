"use client";
/**
 * The device is the store (the family's rule until accounts exist): the lens and
 * where you are on the Path, in localStorage. No name, no free text — a lens code,
 * a pack id and two counters.
 */
import { useSyncExternalStore } from "react";
import { LENSES, type Lens, type LessonPack } from "./content/schemas";
import { resolvePosition } from "./sessions/advance";
import type { Position } from "./sessions/compose";
import { asset } from "./base";

const LENS_KEY = "bp_lens";
const AT_KEY = "bp_at";
const EVT = "bp-store";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, v: string) {
  try {
    localStorage.setItem(key, v);
  } catch {}
  window.dispatchEvent(new Event(EVT));
}
function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** null until the device has been read (first paint is the same on server and client). */
export function useLens(): Lens | null {
  return useSyncExternalStore(
    subscribe,
    () => {
      const v = read(LENS_KEY);
      return (LENSES as readonly string[]).includes(v ?? "") ? (v as Lens) : "IN";
    },
    () => null,
  );
}
/** Only what they told us: null when they never did. For pages before sign-up, where nothing is assumed. */
export function useToldLens(): Lens | null {
  return useSyncExternalStore(subscribe, () => { const v = read(LENS_KEY); return (LENSES as readonly string[]).includes(v ?? "") ? (v as Lens) : null; }, () => null);
}
export const setLens = (l: Lens) => write(LENS_KEY, l);

export function useRawPosition(): string | null {
  return useSyncExternalStore(subscribe, () => read(AT_KEY) ?? "", () => null);
}
export function positionIn(path: LessonPack[], raw: string | null): Position {
  let v: unknown = null;
  try {
    v = JSON.parse(raw || "null");
  } catch {}
  return resolvePosition(path, v);
}
export function savePosition(p: Position) {
  write(AT_KEY, JSON.stringify({ packId: p.packId, cardsDone: p.cardsDone, quizDone: p.quizDone }));
}

/** One lens's path, as emitted at build time by scripts/emit-paths.ts. */
const cache = new Map<Lens, Promise<LessonPack[]>>();
export function fetchPath(lens: Lens): Promise<LessonPack[]> {
  if (!cache.has(lens))
    cache.set(
      lens,
      fetch(asset(`/data/path-${lens}.json`)).then((r) => {
        if (!r.ok) throw new Error(`path ${lens}: ${r.status}`);
        return r.json();
      }),
    );
  return cache.get(lens)!;
}

let journeys: Promise<LessonPack[]> | null = null;
/** The journey lessons (scripts/emit-paths.ts); asked again if it failed. */
export const fetchJourneys = (): Promise<LessonPack[]> =>
  (journeys ??= fetch(asset("/data/journeys.json")).then((r) => {
    if (!r.ok) throw new Error(`journeys: ${r.status}`);
    return r.json();
  }).catch((e) => { journeys = null; throw e; }));

/** Cards already done in short sessions for this lesson, if it is the current one. */
export function positionOf(packId: string): number {
  try {
    const v = JSON.parse(read(AT_KEY) || "null");
    return v?.packId === packId && Number.isInteger(v.cardsDone) ? v.cardsDone : 0;
  } catch {
    return 0;
  }
}
