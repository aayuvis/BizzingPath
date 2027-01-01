"use client";
import { useEffect, useState } from "react";
import { asset } from "@/lib/base";
import { readNet, type Net, type NetFile } from "@/lib/coach/net";

let asked: Promise<Net> | undefined;
const get = async (f: string) => { const r = await fetch(asset(`/ask/${f}`)); if (!r.ok) throw new Error(String(r.status)); return r; };
/** About half a megabyte, asked for once, when somebody is about to type. If it can't be had, the search does it alone. */
const load = () => (asked ??= Promise.all([get("net.json").then((r) => r.json() as Promise<NetFile>), get("net.bin").then((r) => r.arrayBuffer())]).then(([j, b]) => readNet(j, b)).catch((e) => { asked = undefined; throw e; }));

/** undefined: on its way, or not wanted yet; null: not to be had now. */
export function useNet(want: boolean): Net | null | undefined {
  const [net, setNet] = useState<Net | null>();
  useEffect(() => { if (!want) return; let on = true; load().then((x) => on && setNet(x), () => on && setNet(null)); return () => { on = false; }; }, [want]);
  return net;
}
