"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Check } from "lucide-react";
import { Brand } from "@/components/brand/Mark";
import { buttonClass } from "@/components/ui/Button";
import { APP } from "@/lib/base";
import { useCanBuy } from "@/lib/native";
import { check, checkout, day, go, MembersError, offer, openNow, plans, said, sendCode, setTry, signOut, tester, useMember, useMembersOn, verify, type Offer, type Saved } from "@/lib/members/client";
import { CONSENT, money, NEWS, PLANS, PROMISE, SELLER, SUPPORT, TRIAL_DAYS, type Plan, type Prices } from "@/lib/members/plans";
import { WHAT } from "@/lib/what";

const BOX = "w-full rounded-control border border-line bg-surface px-4 py-3 text-[1.05rem] text-ink placeholder:text-ink-muted";
const Oops = ({ children }: { children: ReactNode }) => <p role="alert" className="mt-3 text-danger">{children}</p>;

/** Where they were going: one of our own pages, or Today. */
const TO = "uc_to";
const safe = (x: string | null) => (x && /^\/[a-z][\w./-]*$/i.test(x) && !x.startsWith("/join") ? x : null);

/** Sign in, choose a plan, pay at Stripe, come back. One thing at a time. */
export function Join() {
  const s = useMember(), on = useMembersOn();
  const [q, setQ] = useState<{ to: string; paid: boolean; back: boolean; signIn: boolean; app: string | null } | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    setTry(p.get("try"));
    let to = safe(p.get("to"));
    try {
      if (to) sessionStorage.setItem(TO, to);
      else to = safe(sessionStorage.getItem(TO));
    } catch {}
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setQ({ to: to ?? "/today", paid: p.has("paid"), back: p.has("back"), signIn: p.has("in"), app: p.get("app") });
  }, []);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col px-5 pb-12 pt-[calc(env(safe-area-inset-top)+32px)]">
      <div className="mb-10 flex items-center justify-between gap-4">
        <Link href="/today" aria-label="Uprooters Club, Today"><Brand size={30} /></Link>
      </div>
      {!q || s === undefined ? <div className="min-h-[50dvh]" aria-busy="true" />
        : q.app && !APP ? <BackToApp how={q.app} />
        : !on ? <div><h1 className="mb-4 text-[2.8rem]">Not open yet</h1><p className="mb-8 text-[1.05rem] text-ink-muted">Membership is on its way. Until then, everything is open.</p><Link href="/today" className={buttonClass("primary", "w-full")}>Go to Today</Link></div>
        : !s ? <SignIn signIn={q.signIn} paid={q.paid} />
        : s.member.open && openNow(s, s.at) ? <Ready to={q.to} s={s} />
        : q.paid ? <Paid />
        : <Choose s={s} back={q.back} />}
      <footer className="mt-auto pt-12 text-[0.88rem] text-ink-muted">
        <p>Sold by {SELLER}. Questions: <a href={`mailto:${SUPPORT}`} className="underline underline-offset-4">{SUPPORT}</a></p>
        <p className="mt-2 flex gap-5"><Link href="/terms" className="underline underline-offset-4">Terms</Link><Link href="/privacy" className="underline underline-offset-4">Privacy</Link></p>
      </footer>
    </main>
  );
}

/** Stripe opened in the phone's browser from our app: this is where it ends. */
function BackToApp({ how }: { how: string }) {
  return (
    <div>
      <h1 className="mb-4 text-[2.8rem]">{how === "paid" ? "Thank you" : how === "back" ? "Nothing was charged" : "All done"}</h1>
      <p className="text-[1.05rem] text-ink-muted">Go back to the Uprooters Club app to carry on. You can close this page.</p>
    </div>
  );
}

function SignIn({ signIn: only, paid }: { signIn: boolean; paid: boolean }) {
  const buy = useCanBuy(), signIn = only || !buy;
  const [email, setEmail] = useState(""), [code, setCode] = useState("");
  const [sent, setSent] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [again, setAgain] = useState(0), [news, setNews] = useState(false);
  const [prices, setPrices] = useState<Prices | null>(null);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => { if (buy) plans().then(setPrices, () => {}); }, [buy]);
  useEffect(() => { if (sent) box.current?.focus(); }, [sent]);
  useEffect(() => {
    if (!again) return;
    const t = setTimeout(() => setAgain(again - 1), 1000);
    return () => clearTimeout(t);
  }, [again]);
  const act = async (f: () => Promise<unknown>) => {
    setBusy(true); setErr("");
    try { await f(); } catch (e) { setErr(said(e)); } finally { setBusy(false); }
  };
  const send = () => act(async () => { await sendCode(email); setSent(true); setCode(""); setAgain(60); });
  const enter = (c: string) => act(() => verify(email, c, news && !signIn && !paid));
  if (sent)
    return (
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); if (code.length === 6) enter(code); }}>
        <h1 className="mb-4 text-[2.8rem]">Check your email</h1>
        <p className="mb-6 text-ink-muted">We sent a 6-digit code to <span className="break-all text-ink">{email.trim()}</span>. If it isn’t there in a minute, look in spam.</p>
        <label htmlFor="code" className="tag mb-2 block">Your code</label>
        <input id="code" ref={box} value={code} inputMode="numeric" autoComplete="one-time-code" maxLength={7} disabled={busy}
          onChange={(e) => { const c = e.target.value.replace(/\D/g, "").slice(0, 6); setCode(c); if (c.length === 6 && c !== code) enter(c); }}
          className={`${BOX} tnum text-center text-[1.8rem] tracking-[0.3em]`} />
        {err && <Oops>{err}</Oops>}
        <button type="submit" disabled={busy || code.length !== 6} className={buttonClass("primary", "mt-5 w-full")}>{busy ? "One moment" : "Continue"}</button>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" disabled={busy || again > 0} onClick={send} className={buttonClass("secondary")}>{again ? `Again in ${again}` : "Send again"}</button>
          <button type="button" disabled={busy} onClick={() => { setSent(false); setErr(""); }} className={buttonClass("secondary")}>Change email</button>
        </div>
      </form>
    );
  return (
    <form noValidate onSubmit={(e: FormEvent) => { e.preventDefault(); send(); }}>
      <h1 className="mb-4 text-[2.8rem]">{signIn || paid ? "Sign in" : `Start ${TRIAL_DAYS} days free`}</h1>
      {!signIn && !paid && <p className="mb-3 text-[1.15rem] font-semibold">{WHAT.line}</p>}
      <p className="mb-6 text-ink-muted">
        {paid ? "Thank you. Sign in with the email you used, and everything opens."
          : signIn ? "No password. We email you a code."
          : prices ? `Then ${money(prices.yearly)} a year or ${money(prices.monthly)} a month. First, your email: no password, we send you a code.`
          : "First, your email. No password: we send you a code."}
      </p>
      <label htmlFor="email" className="tag mb-2 block">Email</label>
      <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" maxLength={254} className={BOX} />
      {!signIn && !paid && (
        <label className="mt-4 flex min-h-11 cursor-pointer items-start gap-3">
          <input type="checkbox" checked={news} onChange={(e) => setNews(e.target.checked)} className="mt-0.5 size-6 shrink-0 accent-[var(--accent)]" />
          <span>{NEWS}</span>
        </label>
      )}
      {err && <Oops>{err}</Oops>}
      <button type="submit" disabled={busy || !email.trim()} className={buttonClass("primary", "mt-5 w-full")}>{busy ? "Sending" : "Email me a code"}</button>
      <p className="mt-4 text-[0.92rem] text-ink-muted">Your lessons and answers stay on this device. We only keep your email and your plan{!signIn && !paid ? ", and whether you ticked the box" : ""}.</p>
      {!signIn && !paid && (
        <section className="mt-10 border-l-4 border-accent pl-5">
          <h2 className="text-[1.8rem]">{PROMISE.title}</h2>
          <p className="mt-2 text-[1.05rem]">{PROMISE.text}</p>
        </section>
      )}
    </form>
  );
}

function Choose({ s, back }: { s: Saved; back: boolean }) {
  const buy = useCanBuy();
  const [away, setAway] = useState(false);
  const [plan, setPlan] = useState<Plan>("yearly");
  const [prices, setPrices] = useState<Prices | null>(null);
  const [trial, setTrial] = useState(s.member.trial);
  const [code, setCode] = useState(""), [deal, setDeal] = useState<(Offer & { code: string }) | null>(null);
  const [yes, setYes] = useState(false), [busy, setBusy] = useState(false);
  const [err, setErr] = useState(""), [codeErr, setCodeErr] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const load = () => plans().then((p) => { setPrices(p); setErr(""); }, (e) => setErr(said(e)));
  useEffect(() => { if (buy) load(); }, [buy]);
  // The dates below are for a payment made today: keep "today" true if the page is left open overnight.
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 60_000); return () => clearInterval(t); }, []);
  const first = day(trial ? now + TRIAL_DAYS * 86400_000 : now);

  const apply = async () => {
    setBusy(true); setCodeErr("");
    try { setDeal({ ...await offer(code), code: code.trim() }); setYes(false); } catch (e) { setCodeErr(said(e)); setDeal(null); } finally { setBusy(false); }
  };
  const start = async () => {
    setBusy(true); setErr("");
    try {
      if (deal) return await tester(deal.code);
      go((await checkout({ plan, cents: prices![plan], trial, consent: CONSENT })).url);
      if (APP) { setAway(true); setBusy(false); }
      return; // stay busy: the page is changing
    } catch (e) {
      setErr(said(e));
      if (e instanceof MembersError && e.why === "changed") { setYes(false); if (e.more.trial !== undefined) setTrial(e.more.trial); if (e.more.prices) setPrices(e.more.prices); }
      if (e instanceof MembersError && e.why === "already") check(true).catch(() => {});
      if (e instanceof MembersError && e.why === "offer") { setDeal(null); setYes(false); }
    }
    setBusy(false);
  };
  const codeBox = (
    <form className="mt-5" onSubmit={(e: FormEvent) => { e.preventDefault(); if (code.trim()) apply(); }}>
      <label htmlFor="offer" className="tag mb-2 block">Have a code?</label>
      <div className="flex gap-2">
        <input id="offer" value={code} onChange={(e) => { setCode(e.target.value); if (deal) { setDeal(null); setYes(false); } }} autoComplete="off" autoCapitalize="characters" maxLength={40} className={`${BOX} min-w-0 flex-1 uppercase`} />
        <button type="submit" disabled={busy || !code.trim()} className={buttonClass("secondary")}>Use it</button>
      </div>
      {codeErr && <Oops>{codeErr}</Oops>}
    </form>
  );
  const who = (
    <p className="mt-8 text-[0.92rem] text-ink-muted">Signed in as <span className="break-all text-ink">{s.member.email}</span>. <button type="button" onClick={signOut} className="min-h-11 underline underline-offset-4">Use another email</button></p>
  );
  if (deal) {
    const end = new Date(now); end.setMonth(end.getMonth() + deal.months);
    return (
      <div>
        <h1 className="mb-4 text-[2.8rem]">{deal.months} months, free</h1>
        <p className="text-ink-muted">Thank you for testing. No card. It stops by itself around {day(end)}, and nothing is charged.</p>
        {codeBox}
        {err && <Oops>{err}</Oops>}
        <button type="button" disabled={busy} onClick={start} className={buttonClass("primary", "mt-6 w-full")}>{busy ? "One moment" : `Start my ${deal.months} months`}</button>
        {who}
      </div>
    );
  }
  if (!buy)
    return (
      <div>
        <h1 className="mb-4 text-[2.8rem]">No membership on this email</h1>
        <p className="text-ink-muted">If you joined with a different one, use that.</p>
        {codeBox}
        {who}
      </div>
    );
  if (away) return <Paid away={() => setAway(false)} />;
  if (!prices) return err ? <div><Oops>{err}</Oops><button type="button" onClick={load} className={buttonClass("secondary", "mt-5 w-full")}>Try again</button>{who}</div> : <div className="min-h-[50dvh]" aria-busy="true" />;
  const per = PLANS[plan].per, one = money(prices[plan]);
  return (
    <div>
      <h1 className="mb-4 text-[2.8rem]">{trial ? `Your ${TRIAL_DAYS} days free` : "Choose your plan"}</h1>
      {back && <p role="status" className="mb-4 text-ink-muted">You came back without paying. Nothing was charged.</p>}
      <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <legend className="sr-only">Your plan</legend>
        {(Object.keys(PLANS) as Plan[]).map((p) => (
          <label key={p} className={`relative cursor-pointer rounded-card border-2 bg-surface p-5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${plan === p ? "border-accent" : "border-line"}`}>
            <input type="radio" name="plan" value={p} checked={plan === p} onChange={() => { setPlan(p); setYes(false); }} className="sr-only" />
            <span className="tag flex items-center justify-between">{PLANS[p].label}{plan === p && <Check size={18} aria-hidden className="text-accent" />}</span>
            <span className="stat mt-3 block text-[2.4rem]">{money(prices[p])}<span className="ml-1 font-sans text-[1rem] font-normal text-ink-muted">a {PLANS[p].per}</span></span>
            <span className="mt-2 block text-[0.92rem] text-ink-muted">{p === "yearly" ? `${money(Math.round(prices.yearly / 12))} a month, paid once a year` : "Paid every month"}</span>
          </label>
        ))}
      </fieldset>
      {codeBox}
      <section aria-label="What you will pay" className="mt-6 rounded-card bg-surface p-5">
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2">
          {trial && <><dt>Today</dt><dd className="font-semibold">$0</dd></>}
          <dt>{trial ? first : `Today, ${first}`}</dt><dd className="font-semibold">{one}</dd>
        </dl>
        <p className="mt-4 text-[0.95rem] text-ink-muted">
          {trial ? `Your first payment is on ${first}. Cancel before then and you pay nothing. ` : ""}
          It renews by itself every {per} until you cancel. Cancel any time on the Me page, in two taps; you keep what you’ve paid for. Any tax is shown before you pay.
        </p>
      </section>
      <label className="mt-5 flex cursor-pointer items-start gap-3">
        <input type="checkbox" checked={yes} onChange={(e) => setYes(e.target.checked)} className="mt-1 size-6 shrink-0 accent-[var(--accent)]" />
        <span>I agree that {SELLER} will charge my card {one} a {per}, starting {trial ? `on ${first}` : "today"}, and that it renews every {per} until I cancel.</span>
      </label>
      {err && <Oops>{err}</Oops>}
      <button type="button" disabled={busy || !yes} onClick={start} className={buttonClass("primary", "mt-6 w-full")}>{busy ? "One moment" : trial ? "Start my 7 days free" : "Join"}</button>
      <p className="mt-3 text-[0.92rem] text-ink-muted">You add your card on the next page, at Stripe. We never see it. By joining you agree to the <Link href="/terms" className="underline underline-offset-4">terms</Link>.</p>
      {who}
    </div>
  );
}

/** Back from Stripe: its message can take a few seconds. `away`: in the apps, Stripe is open in the browser and they may yet come back without paying. */
function Paid({ away }: { away?: () => void }) {
  const [back, setBack] = useState(!away);
  const [late, setLate] = useState(false);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (back) return;
    const look = () => { if (document.visibilityState === "visible") setBack(true); };
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [back]);
  useEffect(() => {
    if (!back) return;
    let live = true;
    (async () => {
      for (let i = 0; live && i < 8; i++) {
        const m = await check(true).catch(() => null);
        if (m?.open || !live) return;
        await new Promise((r) => setTimeout(r, 2500));
      }
      if (live) setLate(true);
    })();
    return () => { live = false; };
  }, [round, back]);
  if (!back)
    return (
      <div>
        <h1 className="mb-4 text-[2.8rem]">Finish at Stripe</h1>
        <p className="text-ink-muted">Its page is open in your browser. Come back here when you’re done.</p>
        <button type="button" onClick={() => setBack(true)} className={buttonClass("primary", "mt-6 w-full")}>I’m done</button>
        <button type="button" onClick={away} className={buttonClass("ghost", "mt-2 w-full")}>Back to the plans</button>
      </div>
    );
  return (
    <div role="status">
      <h1 className="mb-4 text-[2.8rem]">{late ? "Almost there" : "Opening everything"}</h1>
      <p className="text-ink-muted">{late ? <>We haven’t heard from Stripe yet. You don’t need to pay again. Try once more in a minute, or write to {SUPPORT}.</> : "This takes a few seconds."}</p>
      {late && <button type="button" onClick={() => { setLate(false); setRound(round + 1); }} className={buttonClass("primary", "mt-6 w-full")}>Look again</button>}
      {late && away && <button type="button" onClick={away} className={buttonClass("ghost", "mt-2 w-full")}>I didn’t pay: back to the plans</button>}
    </div>
  );
}

function Ready({ to, s }: { to: string; s: Saved }) {
  const router = useRouter();
  const m = s.member;
  return (
    <div>
      <p className="tag mb-3 text-accent">Members</p>
      <h1 className="mb-4 text-[2.8rem]">You’re in</h1>
      <p className="mb-8 text-ink-muted">{m.status === "trialing" && m.renews ? `Free until ${day(m.renews)}. ` : m.plan === "tester" && m.until ? `Free until ${day(m.until)}. ` : ""}Your plan is on the Me page, where you can cancel any time.</p>
      <button type="button" onClick={() => router.replace(to)} className={buttonClass("primary", "w-full")}>Go on</button>
    </div>
  );
}
