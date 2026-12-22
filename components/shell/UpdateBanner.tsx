"use client";
import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { asset } from "@/lib/base";

const BUILD = process.env.NEXT_PUBLIC_BUILD_ID ?? "dev";

/**
 * Each deploy writes version.json with its build id. When the live one differs
 * from the one this page was built with, offer a reload — checked on return to
 * the tab and every five minutes, never mid-tap.
 */
export function UpdateBanner() {
  const [stale, setStale] = useState(false);
  useEffect(() => {
    if (BUILD === "dev") return;
    let live = true;
    const check = async () => {
      try {
        const r = await fetch(asset(`/version.json?t=${Date.now()}`), { cache: "no-store" });
        const v = (await r.json()) as { build?: string };
        if (live && v.build && v.build !== BUILD) setStale(true);
      } catch {}
    };
    const onVis = () => document.visibilityState === "visible" && check();
    check();
    const t = setInterval(check, 5 * 60_000);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      live = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  if (!stale) return null;
  return (
    <div role="status" className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-50 px-3 lg:bottom-4 lg:left-[232px]">
      <div className="mx-auto flex max-w-[560px] items-center gap-3 rounded-card bg-surface-muted px-4 py-3 text-white shadow-lg">
        <span className="flex-1 text-[0.95rem]">A new version of Uprooters Club is ready.</span>
        <button type="button" onClick={() => location.reload()} className="inline-flex min-h-10 items-center gap-1.5 rounded-control bg-accent px-4 font-semibold text-accent-ink">
          <RefreshCw size={16} aria-hidden /> Reload
        </button>
      </div>
    </div>
  );
}
