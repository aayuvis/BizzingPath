"use client";
/** Moving weather over a painted frame: rain, embers, lightning. Drawn on one canvas; still under reduced motion. */
import { useEffect, useRef } from "react";

export type Sky = "rain" | "embers" | "storm";

export function Weather({ sky }: { sky: Sky }) {
  const el = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = el.current!, g = c.getContext("2d")!;
    const w = (c.width = innerWidth), h = (c.height = innerHeight);
    const rain = Array.from({ length: sky === "embers" ? 0 : 130 }, () => ({ x: Math.random() * w * 1.2, y: Math.random() * h, z: 0.4 + Math.random() * 0.6 }));
    const glow = Array.from({ length: sky === "rain" ? 0 : 46 }, () => ({ x: Math.random() * w, y: Math.random() * h, z: 0.3 + Math.random() * 0.7, a: Math.random() * 6 }));
    let raf = 0, last = performance.now(), flash = 0, next = last + 1200;
    const draw = (now: number) => {
      const dt = Math.min(50, now - last) / 1000;
      last = now;
      g.clearRect(0, 0, w, h);
      if (sky === "storm" && now > next) { flash = 1; next = now + 3500 + Math.random() * 3500; }
      if (flash > 0.02) { g.fillStyle = `rgba(205,220,255,${flash * 0.28})`; g.fillRect(0, 0, w, h); flash *= Math.exp(-dt * 7); }
      g.lineWidth = 1.1;
      for (const d of rain) {
        d.y += dt * 1150 * d.z; d.x -= dt * 230 * d.z;
        if (d.y > h) { d.y = -30; d.x = Math.random() * w * 1.2; }
        g.strokeStyle = `rgba(215,228,245,${0.3 * d.z})`;
        g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x + 5 * d.z, d.y - 26 * d.z); g.stroke();
      }
      for (const e of glow) {
        e.y -= dt * 62 * e.z; e.a += dt * 2; e.x += Math.sin(e.a) * dt * 26;
        if (e.y < -10) { e.y = h * 0.95; e.x = Math.random() * w; }
        g.fillStyle = `rgba(255,${150 + 60 * e.z},70,${(0.35 + 0.4 * Math.sin(e.a * 2.3) ** 2) * Math.min(1, e.y / (h * 0.3))})`;
        g.beginPath(); g.arc(e.x, e.y, 0.9 + 1.7 * e.z, 0, 7); g.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [sky]);
  return <canvas ref={el} aria-hidden className="absolute inset-0 h-full w-full" />;
}
