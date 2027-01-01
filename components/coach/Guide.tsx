"use client";
/** The coach's first question. Pills, the likeliest for this person first; eight areas with six answers each; or a sentence. All of them end in one thing to start with.
 *  Where you are is in the address, so Back goes one question back. What is typed is never kept or sent. */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, Search, X } from "lucide-react";
import { Row, meta } from "@/components/library/bits";
import { useIndex } from "@/components/library/useIndex";
import { useLibrary } from "@/components/library/useLibrary";
import { BOX } from "@/components/tools/bits";
import { buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { at, GUIDE, inDanger, reply, thing, type Situation } from "@/lib/coach/guide";
import { likely, type Taps } from "@/lib/coach/likely";
import { byWhen, inOrder, NO_NEXT, sound, type Next } from "@/lib/coach/next";
import { saveNext, tapped, useKey } from "@/lib/lesson/state";
import type { Session } from "@/lib/library";
import { atHome, AXES, GOALS, goalLabel, settled } from "@/lib/onboarding/config";
import { useProfile } from "@/lib/profile";
import { isKnown } from "@/lib/score";
import type { Answers } from "@/lib/skills";
import { leans } from "@/lib/style";
import { NO_STYLE, type StyleLog } from "@/lib/style-log";
import { dayNumber } from "@/lib/today";
import { useRating } from "@/lib/useRating";
import { Bubble, Pick, Picks } from "./bits";
import { NextPicker } from "./NextPicker";
import { useNet } from "./useNet";

type Lib = ReturnType<typeof useLibrary>;
const onHash = (cb: () => void) => { addEventListener("hashchange", cb); return () => removeEventListener("hashchange", cb); };
const go = (to: string) => { history.pushState(null, "", to ? `#${to}` : location.pathname); dispatchEvent(new HashChangeEvent("hashchange")); };
/** Open a situation, and remember that it was opened. */
const openIt = (where: string) => { tapped(where, dayNumber()); go(where); };
const TONE = { first: "bg-accent text-accent-ink hover:opacity-90", next: "bg-lens-tint text-ink ring-2 ring-inset ring-accent hover:bg-surface-muted", rest: "bg-surface-muted text-ink hover:bg-line" };
const Pill = ({ text, tone, onClick }: { text: string; tone: keyof typeof TONE; onClick: () => void }) => <button type="button" data-tone={tone} onClick={onClick} className={`min-h-12 rounded-full px-4 py-2 text-left text-[1.02rem] font-semibold leading-tight ${TONE[tone]}`}>{text}</button>;
const quiet = "min-h-12 font-semibold text-ink-muted underline underline-offset-4 hover:text-ink";

export function Guide({ talks }: { /** the talks of one room */ talks: (group: string) => React.ReactNode }) {
  const l = useLibrary(), { need, opt } = at(useSyncExternalStore(onHash, () => location.hash, () => ""));
  const [text, setText] = useState(""), [near, setNear] = useState(false), asked = text.trim().length > 1;
  const end = useRef<HTMLDivElement>(null), where = `${need?.id}/${opt?.id}`, area = !!need?.label;
  useEffect(() => { if (need) end.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [need, where]);
  const pick = (to: string) => { setText(""); if (to.includes("/")) openIt(to); else go(to); };
  return (
    <div className="max-w-[640px] space-y-3">
      <label className="relative mb-5 block">
        <span className="sr-only">Ask the coach</span>
        <Search size={20} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input type="text" enterKeyHint="search" value={text} maxLength={120} autoComplete="off" placeholder={GUIDE.hint} onFocus={() => setNear(true)} onChange={(e) => setText(e.target.value)} className={`${BOX} !pl-12 !pr-14`} />
        {text && <button type="button" aria-label="Clear" onClick={() => setText("")} className="absolute right-1 top-1/2 grid size-12 -translate-y-1/2 place-items-center text-ink-muted hover:text-ink"><X size={20} aria-hidden /></button>}
      </label>
      {asked ? <Typed text={text} l={l} near={near} pick={pick} /> : !need ? <First l={l} pick={pick} /> : <>
        <Bubble m={{ k: "coach", text: GUIDE.ask }} />
        {area && <><Bubble m={{ k: "me", text: need.label }} /><Bubble m={{ k: "coach", text: need.q }} /></>}
        {!opt ? <Picks key={need.id}>{need.opts.map((o) => <Pick key={o.id} text={o.label} onClick={() => pick(`${need.id}/${o.id}`)} />)}</Picks> : <>
          <Bubble m={{ k: "me", text: opt.label }} />
          {"refs" in opt ? <><Bubble m={{ k: "coach", text: opt.line }} />{l && <Answer list={opt.refs.flatMap((r) => thing(r, l.lens) ?? [])} l={l} />}</> : <div className="lg:w-[min(1000px,calc(100vw-420px))]">{talks(opt.group)}</div>}
        </>}
        <div ref={end} className="flex scroll-mb-28 flex-wrap gap-x-6 lg:scroll-mb-6">
          {opt && area && <button type="button" onClick={() => go(need.id)} className={quiet}>{need.label}</button>}
          <button type="button" onClick={() => go("")} className={quiet}>Something else</button>
        </div>
      </>}
    </div>
  );
}

const SHOWN = 8, NO_TAPS: Taps = {}, NO_ANSWERS: Answers = {};
/** The likeliest for this person, by what they told us and what they open here; then the eight areas. */
function First({ l, pick }: { l: Lib; pick: (to: string) => void }) {
  const profile = useProfile(), rating = useRating(), answers = useKey<Answers>("bp_answers", NO_ANSWERS);
  const kept = useKey<Next[]>("bp_next", NO_NEXT), taps = useKey<Taps>("bp_taps", NO_TAPS), style = useKey<StyleLog>("bp_style", NO_STYLE);
  const [today] = useState(() => dayNumber()), [all, setAll] = useState(false), [draft, setDraft] = useState<Next[] | null>(null);
  const a = profile?.answers, goal = a?.goal;
  // before they gave a day, the goal from the start still counts
  const next = useMemo(() => { const k = sound(kept); return inOrder(k.length ? k : goal ? [{ id: goal, due: null }] : []); }, [kept, goal]);
  const list = useMemo(() => {
    if (!l || profile === undefined || !rating || !answers || !taps || !style || !kept) return null;
    const due = l.interview && !l.interview.end && !l.interview.how && !next.some((x) => x.id === "interview") ? [{ id: "interview" as const, due: l.interview.due }] : [];
    return likely({
      today, next: [...due, ...next], issues: a?.issues ?? [], leads: a && a.role !== "ic", fresh: a && !settled(a.time), away: a ? !atHome(a.time) || l.lens !== "US" : undefined,
      low: isKnown(profile, rating, answers) ? [...AXES].sort((x, y) => rating.now[x.id] - rating.now[y.id])[0].id : undefined,
      style: Object.keys(style.a ?? {}).length >= 20 ? Object.fromEntries(leans(style.a).map((x) => [`${x.scale.id}.${x.side}`, !x.close])) : {},
      taps: Object.fromEntries(Object.entries(taps).filter(([, x]) => x?.n > 0 && x.day > 0)), done: (r) => (r.startsWith("p:") ? l.over(r.slice(2)) : l.done(r)),
    });
  }, [l, profile, rating, answers, taps, style, kept, next, a, today]);
  if (!list) return <div className="min-h-[70dvh]" aria-busy="true" />;
  const name = (id: string) => goalLabel(GOALS.find((g) => g.id === id)!, a?.role ?? "ic");
  return (
    <>
      <section aria-label={list[0].strong ? GUIDE.likely : GUIDE.any}>
        <h2 className="mb-1 text-[1.7rem]">{list[0].strong ? GUIDE.likely : GUIDE.any}</h2>
        <p className="flex flex-wrap items-center gap-x-3 text-ink-muted">
          {next.length > 0 && <span>{next.map((x) => [name(x.id), byWhen(x.due, today)].filter(Boolean).join(" ")).join(" · ")}</span>}
          {!draft && <button type="button" onClick={() => setDraft(sound(kept).length ? sound(kept) : next)} className={quiet}>{!next.length ? "Tell me what’s next for you" : next.some((x) => x.due === null) ? "Add a date" : "Change"}</button>}
        </p>
        {draft && (
          <div className="rise mb-5 mt-2 rounded-[22px] bg-bg p-1">
            <NextPicker today={today} value={draft} onChange={setDraft} options={GOALS.filter((g) => g.id !== "land" || !a || !atHome(a.time)).map((g) => ({ id: g.id, label: goalLabel(g, a?.role ?? "ic") }))} />
            <button type="button" onClick={() => { saveNext(draft); setDraft(null); }} className={buttonClass("primary", "mt-3 w-full")}>Save</button>
          </div>
        )}
        <div className="mt-2 flex flex-wrap gap-2">
          {list.slice(0, all ? undefined : SHOWN).map((s, i) => <Pill key={s.at} text={s.pill} tone={i < SHOWN && s.strong ? (i < 3 ? "first" : "next") : "rest"} onClick={() => pick(s.at)} />)}
        </div>
        {!all && <button type="button" onClick={() => setAll(true)} className={`${quiet} mt-1`}>{GUIDE.all.replace("{}", String(list.length))}</button>}
      </section>
      <section aria-label={GUIDE.areas} className="pt-5">
        <h2 className="mb-3 text-[1.7rem]">{GUIDE.areas}</h2>
        <div className="flex flex-wrap gap-2">{GUIDE.needs.map((n) => <Pill key={n.id} text={n.label} tone="rest" onClick={() => pick(n.id)} />)}</div>
      </section>
    </>
  );
}

function Typed({ text, l, near, pick }: { text: string; l: Lib; near: boolean; pick: (to: string) => void }) {
  const index = useIndex(), net = useNet(near || !!text), [none, setNone] = useState(false);
  if (inDanger(text)) return <div role="status"><Bubble m={{ k: "coach", text: GUIDE.crisis }} /></div>;
  if (index === undefined || net === undefined || !l) return <p role="status" className="text-ink-muted">Looking</p>;
  const r = reply(text, l.lens, net ?? undefined, index ?? undefined), empty = !r.is && !r.near.length && !r.list.length;
  const areas = <div role="group" aria-label={GUIDE.areas} className="flex flex-wrap gap-2 pt-1">{GUIDE.needs.map((n) => <Pill key={n.id} text={n.label} tone="rest" onClick={() => pick(n.id)} />)}</div>;
  const close = (tone: (i: number) => keyof typeof TONE) => <div role="group" aria-label={GUIDE.closest} className="flex flex-wrap gap-2 pt-1">{r.near.map((s: Situation, i) => <Pill key={s.at} text={s.pill} tone={tone(i)} onClick={() => pick(s.at)} />)}{!none && <button type="button" onClick={() => setNone(true)} className={`${quiet} px-2`}>{GUIDE.none}</button>}</div>;
  return <>
    <div role="status"><Bubble m={{ k: "coach", text: empty ? GUIDE.nothing : r.is ? r.is.line : r.near.length ? GUIDE.closest : GUIDE.found }} /></div>
    {empty ? areas : <>
      {!r.is && r.near.length > 0 && close((i) => (i ? "next" : "first"))}
      {none && !r.is && areas}
      {r.list.length > 0 && <Answer list={r.list} l={l} small={!r.is && r.near.length > 0} />}
      {r.is && r.near.length > 0 && <div className="pt-3"><p className="pb-1 font-semibold text-ink-muted">{GUIDE.more_}</p>{close(() => "rest")}</div>}
      {none && r.is && areas}
    </>}
  </>;
}

/** One thing, large. The rest below it, small. */
function Answer({ list, l, small }: { list: Session[]; l: NonNullable<Lib>; small?: boolean }) {
  const [one, ...rest] = list, rows = (x: Session[]) => <ul className="grid gap-2">{x.map((s) => <li key={s.ref}><Row s={s} done={s.kind === "program" ? l.over(s.ref.slice(2)) : l.done(s.ref)} /></li>)}</ul>;
  if (small) return <section aria-label="For you" className="pt-3"><p className="pb-2 font-semibold text-ink-muted">{GUIDE.then}</p>{rows(list)}</section>;
  return (
    <section aria-label="For you" className="rise space-y-2.5 pt-1">
      <Link href={one.href} className="group grid grid-cols-[120px_1fr] overflow-hidden rounded-[22px] border-2 border-accent bg-surface hover:bg-surface-muted sm:grid-cols-[200px_1fr]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset(one.img)} alt="" className="h-full min-h-[150px] w-full object-cover object-[50%_25%]" />
        <span className="flex flex-col justify-center gap-2 p-4">
          <span className="font-display text-[1.7rem] font-bold uppercase leading-[0.95]">{one.title}</span>
          <span className="text-ink-muted">{meta(one)}</span>
          <span className="inline-flex items-center gap-1.5 font-bold text-accent">Start<ArrowRight size={18} aria-hidden /></span>
        </span>
      </Link>
      {rest.length > 0 && <><p className="pt-2 font-semibold text-ink-muted">{GUIDE.then}</p>{rows(rest)}</>}
    </section>
  );
}
