"use client";
/** Waits for the right moment, then invites. lib/members/pitch.ts says when and what. */
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { openNow, saved, useMembersOn } from "@/lib/members/client";
import { due } from "@/lib/members/pitch";
import { useCanBuy } from "@/lib/native";
import { heardAt } from "@/lib/speech/device";

const InviteCard = dynamic(() => import("./InviteCard").then((m) => m.InviteCard), { ssr: false });
const SHOWN = "uc_invite", SECS = "uc_secs";
const TYPING = "input:not([type=checkbox], [type=radio], [type=button], [type=range]), textarea, select";
const busy = () =>
  !!document.querySelector("dialog[open], [role=dialog]") ||
  heardAt() !== null ||
  [...document.querySelectorAll<HTMLMediaElement>("video, audio")].some((m) => !m.paused && !m.muted) ||
  !!document.activeElement?.matches(TYPING);

export function Invite() {
  const on = useMembersOn(), buy = useCanBuy();
  return on && buy ? <Wait /> : null;
}

/** One clock for the whole visit: moving between pages, scrolling and tapping never stop it or start it again. */
function Wait() {
  const path = usePathname();
  const at = useRef({ path, since: 0 });
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { at.current = { path, since: Date.now() }; }, [path]);
  useEffect(() => {
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      try {
        const { path, since } = at.current, now = Date.now(), secs = Number(sessionStorage.getItem(SECS) ?? 0) + 0.5, last = localStorage.getItem(SHOWN);
        sessionStorage.setItem(SECS, String(secs));
        if (!due({ path, secs, here: (now - since) / 1000, shown: last === null ? null : Number(last), member: openNow(saved(), now), busy: busy(), now })) return;
        localStorage.setItem(SHOWN, String(now));
        setOpen(path);
      } catch {} // no storage: it could not be remembered, so it is not shown
    }, 500);
    return () => clearInterval(t);
  }, []);
  return open === path ? <InviteCard path={path} onClose={() => setOpen(null)} /> : null;
}
