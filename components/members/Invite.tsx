"use client";
/** Waits for the right moment, then invites. lib/members/pitch.ts says when and what. */
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { openNow, saved, useMembersOn } from "@/lib/members/client";
import { due } from "@/lib/members/pitch";
import { useCanBuy } from "@/lib/native";
import { heardAt } from "@/lib/speech/device";

const InviteCard = dynamic(() => import("./InviteCard").then((m) => m.InviteCard), { ssr: false });
const SHOWN = "uc_invite", SECS = "uc_secs";
const busy = () =>
  !!document.querySelector("dialog[open], [role=dialog]") ||
  heardAt() !== null ||
  [...document.querySelectorAll<HTMLMediaElement>("video, audio")].some((m) => !m.paused && !m.muted) ||
  /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? "");

export function Invite() {
  const on = useMembersOn(), buy = useCanBuy();
  return on && buy ? <Wait /> : null;
}

function Wait() {
  const path = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => {
    let here = 0;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      try {
        const secs = Number(sessionStorage.getItem(SECS) ?? 0) + 1, last = localStorage.getItem(SHOWN), now = Date.now();
        sessionStorage.setItem(SECS, String(secs));
        if (!due({ path, secs, here: ++here, shown: last === null ? null : Number(last), member: openNow(saved(), now), busy: busy(), now })) return;
        localStorage.setItem(SHOWN, String(now));
        setOpen(path);
      } catch {} // no storage: it could not be remembered, so it is not shown
    }, 1000);
    return () => clearInterval(t);
  }, [path]);
  return open === path ? <InviteCard path={path} onClose={() => setOpen(null)} /> : null;
}
