"use client";
import { useEffect, useState } from "react";
import { asset } from "@/lib/base";
import type { Index } from "@/lib/search";

let asked: Promise<Index> | undefined;
/** Asked for once; if it fails (offline), titles are searched and the next search asks again. */
const load = () => (asked ??= fetch(asset("/data/search.json")).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Index>; }).catch((e) => { asked = undefined; throw e; }));

/** What everything is about. undefined: on its way; null: not to be had now. */
export function useIndex(): Index | null | undefined {
  const [index, setIndex] = useState<Index | null>();
  useEffect(() => { let on = true; load().then((x) => on && setIndex(x), () => on && setIndex(null)); return () => { on = false; }; }, []);
  return index;
}
