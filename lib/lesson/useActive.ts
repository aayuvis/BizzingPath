"use client";
import { useEffect } from "react";
import { addActive } from "./state";
import { dayNumber } from "../today";

const TICK = 15;

/**
 * Counts active time: a 15-second tick is added only while the page is visible
 * and the user touched, clicked, scrolled or typed in the last minute. Time on
 * an idle screen is not counted. Hands-free (drive) counts while it is playing.
 */
export function useActiveTime(on = true, handsFree = false) {
  useEffect(() => {
    if (!on) return;
    let last = Date.now();
    const poke = () => (last = Date.now());
    const evs = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, poke, { passive: true }));
    const t = setInterval(() => {
      if (handsFree || (document.visibilityState === "visible" && Date.now() - last < 60_000)) addActive(dayNumber(), TICK);
    }, TICK * 1000);
    return () => {
      clearInterval(t);
      evs.forEach((e) => window.removeEventListener(e, poke));
    };
  }, [on, handsFree]);
}
