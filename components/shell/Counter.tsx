"use client";
/** Counts the page that opened, once it has stayed open a moment. What and why: lib/count.ts. */
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { count } from "@/lib/count";
import { pageOf } from "@/lib/usage";

function Count() {
  const path = usePathname(), own = useSearchParams().get("count");
  useEffect(() => { if (own === "0" || own === "1") try { if (own === "0") localStorage.setItem("uc_count", "0"); else localStorage.removeItem("uc_count"); } catch {} }, [own]);
  useEffect(() => { const t = setTimeout(() => count(...pageOf(path)), 1000); return () => clearTimeout(t); }, [path]);
  return own === "0" ? <p role="status" className="fixed inset-x-4 top-4 z-50 mx-auto w-fit rounded-control bg-accent px-5 py-3 font-bold text-accent-ink">Visits from this device aren’t counted.</p> : null;
}
export const Counter = () => <Suspense><Count /></Suspense>;
