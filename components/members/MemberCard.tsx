"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Card } from "@/components/shell/Page";
import { ButtonLink, buttonClass } from "@/components/ui/Button";
import { useCanBuy } from "@/lib/native";
import { check, day, go, openNow, portal, removeAccount, said, setNews, signOut, useMember, useMembersOn } from "@/lib/members/client";
import { NEWS, type Member } from "@/lib/members/plans";

const NAME = { yearly: "Yearly", monthly: "Monthly", tester: "Tester" };
function how(m: Member, open: boolean): string {
  if (!open) return m.status === "none" ? "No plan yet." : "Your membership has ended. Nothing more is charged.";
  if (m.plan === "tester") return `Free until ${day(m.until!)}. No card. It stops by itself.`;
  if (m.ends) return `Cancelled. Open until ${day(m.ends)}. Nothing more is charged.`;
  if (m.status === "past_due") return "Your last payment didn’t go through. Please check your card, or everything closes in a few days.";
  if (m.status === "trialing") return `Free until ${day(m.renews!)}. Your first payment is that day.`;
  return m.renews ? `Renews on ${day(m.renews)}.` : "Open.";
}

/** Your membership, on Me: the plan, the next payment, cancel, sign out, delete. */
export function MemberCard() {
  return useMembersOn() ? <Membership /> : null;
}

function Membership() {
  const s = useMember();
  const buy = useCanBuy();
  const [now] = useState(() => Date.now());
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [sure, setSure] = useState(false), [gone, setGone] = useState(false);
  useEffect(() => { if (new URLSearchParams(location.search).has("member")) check(true).catch(() => {}); }, []);
  if (s === undefined) return null;
  const m = s?.member, open = openNow(s, now);
  const act = async (f: () => Promise<unknown>) => {
    setBusy(true); setErr("");
    try { await f(); } catch (e) { setErr(said(e)); }
    setBusy(false);
  };
  const paid = !!m && m.plan !== "tester" && m.status !== "none";
  return (
    <Card>
      <h2 className="mb-1 text-[1.7rem]">Membership</h2>
      {!m ? (
        <>
          <p className="mb-4 text-ink-muted">{gone ? "Your account is deleted. Your progress is still on this device." : "You’re not signed in."}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {buy && <ButtonLink href="/join?to=/me" className="w-full">Join</ButtonLink>}
            <ButtonLink href="/join?to=/me&in=1" variant="secondary" className="w-full">Sign in</ButtonLink>
          </div>
        </>
      ) : (
        <>
          <p className="break-all text-[0.92rem] text-ink-muted">{m.email}</p>
          {m.plan && <p className="mt-3 text-[1.1rem] font-semibold">{NAME[m.plan]}</p>}
          <p className="mb-4 mt-1">{how(m, open)}</p>
          {typeof m.news === "boolean" && (
            <label className="mb-4 flex min-h-11 cursor-pointer items-start gap-3">
              <input type="checkbox" checked={m.news} onChange={(e) => { const on = e.target.checked; act(() => setNews(on)); }} className="mt-0.5 size-6 shrink-0 accent-[var(--accent)]" />
              <span>{NEWS}</span>
            </label>
          )}
          <div className="flex flex-col gap-2">
            {!open && buy && <ButtonLink href="/join?to=/me" className="w-full">Choose a plan</ButtonLink>}
            {paid && buy && <button type="button" disabled={busy} onClick={() => act(async () => go((await portal()).url))} className={buttonClass("secondary", "w-full")}>Card and receipts</button>}
            {paid && open && !m.ends && <button type="button" disabled={busy} onClick={() => act(async () => go((await portal("cancel")).url))} className={buttonClass("secondary", "w-full")}>Cancel membership</button>}
            <button type="button" disabled={busy} onClick={signOut} className={buttonClass("secondary", "w-full")}>Sign out</button>
            {sure ? (
              <div className="mt-2 rounded-control border border-line p-4">
                <p className="mb-3">This deletes your email and plan from our server{open ? ", stops any payment and closes your membership today" : ""}. Your progress stays on this device.</p>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" disabled={busy} onClick={() => act(async () => { await removeAccount(); setGone(true); setSure(false); })} className={buttonClass("secondary", "!text-danger")}>Delete it</button>
                  <button type="button" disabled={busy} onClick={() => setSure(false)} className={buttonClass("secondary")}>Keep it</button>
                </div>
              </div>
            ) : <button type="button" onClick={() => setSure(true)} className={buttonClass("ghost", "w-full !text-ink-muted")}>Delete my account</button>}
          </div>
        </>
      )}
      {err && <p role="alert" className="mt-3 text-danger">{err}</p>}
      <p className="mt-4 flex gap-5 text-[0.88rem] text-ink-muted"><Link href="/terms" className="underline underline-offset-4">Terms</Link><Link href="/privacy" className="underline underline-offset-4">Privacy</Link></p>
    </Card>
  );
}
