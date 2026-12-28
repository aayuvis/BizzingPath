"use client";
/** One interview, from the day it's set to the day they answer. One thing on the screen at a time. */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, Check } from "lucide-react";
import { BOX, CopyButton } from "@/components/tools/bits";
import { NextStrip } from "@/components/library/bits";
import { buttonClass } from "@/components/ui/Button";
import { Bubble, DayPicks, Pick, Picks } from "@/components/coach/bits";
import { choices, dayName, daysFrom, spoken } from "@/lib/coach/moments";
import { clock, daysOf, finish, fresh, listenFrom, lookAt, nextStep, nudge, phaseOf, PLAN, PUSH, QUESTIONS, went, type Interview, type StepId } from "@/lib/interview";
import { saveInterview, saveTool, useKey, type ToolNotes } from "@/lib/lesson/state";
import { stopSpeaking, warm } from "@/lib/speech/device";
import { dayNumber } from "@/lib/today";
import { Aloud } from "./Aloud";

const cap = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
const change = (f: (p: Interview) => Interview) => saveInterview((p) => (p ? f(p) : p));
export const H1 = ({ children }: { children: ReactNode }) => <h1 className="mb-3 text-[3rem] !leading-[0.9] lg:text-[4rem]">{children}</h1>;
const List = ({ items }: { items: string[] }) => <ul className="list-disc space-y-2 pl-5 marker:text-accent">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
const small = "min-h-12 font-semibold text-ink-muted underline underline-offset-4";

export function InterviewView() {
  const p = useKey<Interview | null>("bp_interview", null);
  const [today, setToday] = useState<number | null>(null);
  const [at, setAt] = useState<StepId | null>(null);
  useEffect(() => { warm(); setToday(dayNumber()); return stopSpeaking; }, []); // eslint-disable-line react-hooks/set-state-in-effect
  useEffect(() => { // a program opens its own step
    const id = new URLSearchParams(location.search).get("step");
    const s = PLAN.steps.find((x) => x.id === id);
    if (s) queueMicrotask(() => setAt(s.id));
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [at]);
  if (today === null) return <div className="min-h-[80dvh]" aria-busy="true" />;
  if (!p) return <Start today={today} was={null} />;
  const ph = phaseOf(p, today);
  if (ph !== "prep") return <After p={p} today={today} ph={ph} />;
  if (!at) return <Steps p={p} today={today} open={setAt} />;
  const done = () => { change((x) => finish(x, at)); setAt(null); };
  return (
    <div className="mx-auto max-w-[680px]">
      <button type="button" onClick={() => { stopSpeaking(); setAt(null); }} className="mb-4 flex min-h-11 items-center gap-2 font-semibold text-ink-muted hover:text-ink"><ArrowLeft size={18} aria-hidden />Your plan</button>
      <H1>{PLAN.steps.find((s) => s.id === at)!.title}</H1>
      {at === "ad" ? <Ad done={done} /> : at === "stories" ? <Stories done={done} /> : at === "aloud" ? <Aloud said={p.said} done={done} /> : at === "push" ? <Push done={done} /> : <TheDay done={done} />}
    </div>
  );
}

function Start({ today, was }: { today: number; was: Interview | null }) {
  return (
    <div className="mx-auto max-w-[680px]">
      <H1>{PLAN.title}</H1>
      <p className="mb-7 text-[1.25rem] font-semibold text-accent">{PLAN.promise}</p>
      <ol className="mb-8 space-y-3">{PLAN.steps.map((s, i) => <li key={s.id} className="flex gap-4"><span aria-hidden className="stat w-6 shrink-0 text-[1.8rem] text-ink-muted">{i + 1}</span><span><span className="block font-semibold">{s.title}</span><span className="block text-ink-muted">{s.line}</span></span></li>)}</ol>
      <h2 className="text-[1.9rem]">{PLAN.ask}</h2>
      <Days today={today} none={PLAN.none} onPick={(d) => saveInterview(() => fresh(d, was))} />
      <Link href="/jobs" className={`mt-6 inline-flex items-center ${small}`}>No interview yet? Find the job first</Link>
    </div>
  );
}
const Days = ({ today, none, onPick }: { today: number; none: string; onPick: (d: number | null) => void }) => (
  <div role="group" aria-label="Which day" className="mt-4 flex flex-wrap gap-2">
    {[...daysFrom(today), [null, none] as const].map(([d, name]) => <button key={name} type="button" onClick={() => onPick(d)} className="min-h-12 rounded-full border-2 border-accent px-4 font-semibold hover:bg-accent hover:text-accent-ink">{name}</button>)}
  </div>
);

function Steps({ p, today, open }: { p: Interview; today: number; open: (s: StepId) => void }) {
  const [move, setMove] = useState(false);
  const next = nextStep(p), due = daysOf(p, today);
  return (
    <div className="mx-auto max-w-[680px]">
      <H1>{p.due === null ? "Your interview" : `Interview ${dayName(p.due, today)}`}</H1>
      <p className="mb-6 text-[1.15rem] text-ink-muted">{next ? PLAN.promise : "You’re ready. Go to bed."}</p>
      <NextStrip className="mb-4" room="interview" open={(id) => open(PLAN.steps.find((x) => x.id === id)!.id)} />
      <ol className="space-y-2.5">
        {PLAN.steps.map((s, i) => {
          const done = p.done.includes(s.id), now = s.id === next, d = due[s.id];
          return (
            <li key={s.id}>
              <button type="button" onClick={() => open(s.id)} className={`flex w-full items-center gap-4 rounded-card p-4 text-left ${now ? "bg-accent text-accent-ink" : "bg-surface hover:bg-surface-muted"}`}>
                <span aria-hidden className={`stat grid size-10 shrink-0 place-items-center rounded-full text-[1.3rem] ${now ? "bg-night text-ink" : done ? "bg-accent text-accent-ink" : "bg-surface-muted"}`}>{done ? <Check size={20} /> : i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block font-display font-bold uppercase leading-none ${now ? "text-[1.9rem]" : "text-[1.4rem]"}`}>{s.title}</span>
                  {!done && <span className={`mt-1.5 block ${now ? "font-semibold" : "text-ink-muted"}`}>{now ? s.line : null} {d !== undefined ? `${cap(dayName(d, today))} · ` : ""}{s.min} min</span>}
                  {done && <span className="sr-only">Done</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {move ? <Days today={today} none={PLAN.none} onPick={(d) => { change((x) => ({ ...x, due: d })); setMove(false); }} /> : (
        <div className="mt-4 flex flex-wrap gap-x-6">
          <button type="button" onClick={() => setMove(true)} className={small}>{p.due === null ? "Now I have a day" : "The day moved"}</button>
          <button type="button" onClick={() => change((x) => ({ ...x, end: "no" }))} className={small}>Not happening anymore</button>
        </div>
      )}
    </div>
  );
}

const Done = ({ onClick, label = "Done" }: { onClick: () => void; label?: string }) => <button type="button" onClick={onClick} className={buttonClass("primary", "mt-8 min-h-14 w-full")}>{label}</button>;
/** What AI is good for here, and the words that keep it from writing the person out. */
export function AskAI({ ai }: { ai: { line: string; prompt: string } }) {
  return (
    <section aria-label="Let AI do this part" className="mt-6 rounded-card border-2 border-line p-5">
      <p className="mb-3 font-semibold">{ai.line}</p>
      <details className="mb-3"><summary className="min-h-11 cursor-pointer py-2 text-ink-muted">See the prompt</summary><p className="whitespace-pre-line rounded-[14px] bg-surface-muted p-4 text-[0.95rem]">{ai.prompt}</p></details>
      <CopyButton text={ai.prompt} label="Copy the prompt" className={buttonClass("secondary", "w-full")} />
    </section>
  );
}

function Ad({ done }: { done: () => void }) {
  return (
    <>
      <ol className="mt-5 space-y-3">{PLAN.ad.do.map((x, i) => <li key={x} className="flex gap-4 rounded-card bg-surface p-4"><span aria-hidden className="stat w-6 shrink-0 text-[1.8rem] text-accent">{i + 1}</span><span>{x}</span></li>)}</ol>
      <AskAI ai={PLAN.ad.ai} />
      <p className="mt-5 text-[0.95rem] text-ink-muted">{PLAN.ad.note}</p>
      <Done onClick={done} />
    </>
  );
}

function Stories({ done }: { done: () => void }) {
  const notes = useKey<Record<string, ToolNotes>>("bp_tools", {}), [i, setI] = useState(0), [eg, setEg] = useState(false);
  if (!notes) return null;
  const s = PLAN.stories, st = s.list[i], key = `star-${st.id}`, f = notes[key]?.f ?? [], look = lookAt(f), last = i === s.list.length - 1;
  return (
    <>
      <p className="mb-5 text-[1.1rem]">{s.intro}</p>
      <div className="mb-5 flex gap-2" role="group" aria-label="Which story">{s.list.map((x, n) => <button key={x.id} type="button" aria-pressed={n === i} onClick={() => { setI(n); setEg(false); }} className={`min-h-11 flex-1 rounded-control font-bold ${n === i ? "bg-ink text-bg" : "bg-surface-muted"}`}>Story {n + 1}{lookAt(notes[`star-${x.id}`]?.f ?? []).length > 1 && <Check size={16} aria-label="written" className="ml-1 inline" />}</button>)}</div>
      <h2 className="text-[2rem]">{st.title}</h2>
      <p className="mb-5 mt-1 text-ink-muted">Answers {st.for}</p>
      <div className="space-y-4">
        {s.parts.map((q, n) => (
          <label key={`${st.id}${q.label}`} className="block">
            <span className="mb-1.5 block font-semibold">{q.label} <span className="font-normal text-ink-muted">{q.hint}</span></span>
            <textarea rows={n === 2 ? 4 : 2} className={BOX} autoComplete="off" value={f[n] ?? ""} placeholder={st.eg[n]} onChange={(e) => saveTool(key, (x) => ({ ...x, f: s.parts.map((_, k) => (k === n ? e.target.value : (x.f?.[k] ?? ""))) }))} />
          </label>
        ))}
      </div>
      <ul aria-label="How it reads" aria-live="polite" className="mt-5 space-y-2 rounded-card bg-surface p-5">{look.map((l) => <li key={l.text} className={`flex gap-3 ${l.ok ? "text-ink-muted" : "font-semibold"}`}><span aria-hidden className={`mt-2 size-2.5 shrink-0 rounded-full ${l.ok ? "bg-accent" : "bg-danger"}`} />{l.text}</li>)}</ul>
      <button type="button" aria-expanded={eg} onClick={() => setEg(!eg)} className={`mt-3 ${small}`}>{eg ? "Hide the example" : "Hear how one sounds"}</button>
      {eg && <p className="rise rounded-card bg-surface-muted p-5 text-[1.1rem]">“{st.eg.join(" ")}”</p>}
      <AskAI ai={s.ai} />
      <p className="mt-4 text-[0.92rem] text-ink-muted">What you type stays on this device.</p>
      <Done label={last ? "Done" : "Next story"} onClick={() => { if (last) done(); else { setI(i + 1); setEg(false); window.scrollTo(0, 0); } }} />
    </>
  );
}

/** The coach's own replies for an interview, all of them, one after another. */
function Push({ done }: { done: () => void }) {
  const [i, setI] = useState(0), [got, setGot] = useState<{ text: string; right: boolean } | null>(null);
  const r = PUSH.replies[i], last = i === PUSH.replies.length - 1;
  return (
    <>
      <p className="mb-5 text-[1.1rem]">{PLAN.push.intro}</p>
      <p className="tag mb-3">{i + 1} of {PUSH.replies.length}</p>
      <div className="space-y-3" role="log" key={r.id}>
        <Bubble m={{ k: "them", text: r.they, voice: PUSH.face }} face={PUSH.face} />
        {!got ? <Picks>{choices(r, i).map((c) => <Pick key={c.text} text={c.text} onClick={() => setGot(c)} />)}</Picks> : <>
          <Bubble m={{ k: "me", text: got.text, off: !got.right }} />
          <Bubble m={{ k: "coach", text: got.right ? (r.note ?? PLAN.push.right[i % 3]) : r.why }} />
          {!got.right && r.you && <><Bubble m={{ k: "coach", text: PLAN.push.instead }} /><Bubble m={{ k: "say", text: r.you, voice: "face-f3" }} /></>}
          {last && <Bubble m={{ k: "coach", text: PLAN.push.done }} />}
        </>}
      </div>
      {got && <Done label={last ? "Done" : "Next"} onClick={() => { if (last) done(); else { setI(i + 1); setGot(null); } }} />}
    </>
  );
}

function TheDay({ done }: { done: () => void }) {
  const d = PLAN.day, part = (label: string, body: ReactNode) => <div className="border-t-2 border-accent-ink/25 py-4 first:border-0 first:pt-0"><p className="mb-1.5 font-semibold">{label}</p><div className="text-[1.15rem] font-bold leading-snug [&_ul]:marker:text-accent-ink">{body}</div></div>;
  return (
    <>
      <div className="mt-5 rounded-[26px] bg-accent p-5 text-accent-ink">
        {part("Bring", <List items={d.bring} />)}
        {part("The first minute", d.first)}
        {part("Ask them", <List items={d.ask} />)}
        {part("Skip", <List items={d.avoid} />)}
        {part("Wear", PUSH.wear)}
        {part("Don’t leave without", d.leave)}
      </div>
      <Done label="I’m ready" onClick={done} />
    </>
  );
}

function After({ p, today, ph }: { p: Interview; today: number; ph: "how" | "thanks" | "wait" | "heard" | "end" }) {
  const a = PLAN.after, note = (text: string) => <div className="rounded-card bg-surface p-5"><p className="mb-4 whitespace-pre-line">{text}</p><CopyButton text={text} className={buttonClass("primary", "w-full")} /></div>;
  const again = (due: number | null) => saveInterview((x) => fresh(due, x));
  const [setting, setSetting] = useState(false);
  if (setting) return <Start today={today} was={p} />;
  const big = "min-h-14 w-full rounded-control border-2 border-accent px-5 text-left text-[1.1rem] font-bold hover:bg-accent hover:text-accent-ink";
  return (
    <div className="mx-auto max-w-[680px] space-y-4">
      {ph === "how" && <>
        <H1>{a.how}</H1>
        <button type="button" className={big} onClick={() => change((x) => went(x, "well", today))}>It went well</button>
        <button type="button" className={big} onClick={() => change((x) => went(x, "mixed", today))}>Not how I wanted</button>
        <button type="button" className={big} onClick={() => change((x) => ({ ...x, due: today + 2 }))}>It hasn’t happened yet</button>
      </>}
      {ph === "thanks" && <>
        <H1>Say thank you</H1>
        <p className="text-[1.1rem]">{p.how === "well" ? a.well : a.mixed}</p>
        <p className="font-semibold">{a.thanks}</p>
        {note(a.note)}
        <p className="text-ink-muted">{a.fix}</p>
        <h2 className="pt-4 text-[1.9rem]">{a.hear}</h2>
        <Days today={today} none={a.unsaid} onPick={(d) => change((x) => ({ ...x, hear: listenFrom(today, d) }))} />
      </>}
      {ph === "wait" && <><H1>Now you wait</H1><p className="text-[1.15rem]">{a.wait.replace("{day}", dayName(p.hear!, today) === "tomorrow" ? "tomorrow" : `${p.hear! - today < 7 ? "on " : ""}${dayName(p.hear!, today)}`)}</p><button type="button" className={small} onClick={() => change((x) => ({ ...x, hear: today }))}>They already answered</button></>}
      {ph === "heard" && <>
        <H1>{a.wrote}</H1>
        <button type="button" className={big} onClick={() => change((x) => ({ ...x, end: "next" }))}>There’s a next round</button>
        <button type="button" className={big} onClick={() => change((x) => ({ ...x, end: "offer" }))}>They made an offer</button>
        <button type="button" className={big} onClick={() => change((x) => ({ ...x, end: "no" }))}>They said no</button>
        <h2 className="pt-5 text-[1.9rem]">Nothing yet</h2>
        {(p.nudged ?? 0) < 2 ? <><p>{a.nudge}</p>{note(a.nudgeNote)}<button type="button" className={buttonClass("secondary", "w-full")} onClick={() => change((x) => nudge(x, today))}>Sent. Ask me in a week</button></> : <p>{a.last}</p>}
      </>}
      {ph === "end" && <>
        <H1>{p.end === "offer" ? "They want you" : p.end === "next" ? "Next round" : p.how ? "On to the next one" : PLAN.title}</H1>
        {(p.end !== "no" || p.how) && <p className="text-[1.15rem]">{a[p.end!]}</p>}
        <Better p={p} />
        {p.end === "offer" && <Link href="/coach/up/offer" className={buttonClass("primary", "min-h-14 w-full")}>Prepare the offer call</Link>}
        <button type="button" className={buttonClass(p.end === "offer" ? "secondary" : "primary", "min-h-14 w-full")} onClick={() => (p.end === "offer" ? again(null) : setSetting(true))}>{p.end === "next" ? "Set the day" : "Another interview"}</button>
      </>}
    </div>
  );
}

/** First try, and now: only where there were two. */
export function Better({ p }: { p: Pick2 }) {
  const rows = QUESTIONS.filter((q) => (p.said[q.id]?.n ?? 0) > 1);
  if (!rows.length) return null;
  return <ul aria-label="First try and now" className="divide-y divide-line rounded-card bg-surface px-5">{rows.map((q) => <li key={q.id} className="flex items-center gap-3 py-3"><span className="min-w-0 flex-1">“{spoken(q.ask)}”</span><span className="tnum text-ink-muted">{clock(p.said[q.id].first)}</span><span aria-hidden>→</span><span className="stat text-[1.6rem] text-accent">{clock(p.said[q.id].last)}</span></li>)}</ul>;
}
type Pick2 = { said: Interview["said"] };
