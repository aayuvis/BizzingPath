"use client";
/** The 24 Laws of Leadership, for members: the list of laws, and a player with one small step on each screen. The address after # is the place. */
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Check, X } from "lucide-react";
import "./drawings.css";
import { ButtonLink, buttonClass } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { NO_LAWS, painting, PARTS, whereAt, type Course, type LawPage, type LawsLog } from "@/lib/laws";
import { saveLaws, useKey } from "@/lib/lesson/state";
import { useActiveTime } from "@/lib/lesson/useActive";
import { laws, MembersError, said, useMember, useMembersOn } from "@/lib/members/client";
import { LAWS } from "@/lib/what";
import { Blocks } from "./Blocks";

const onHash = (cb: () => void) => { addEventListener("hashchange", cb); return () => removeEventListener("hashchange", cb); };
export function LawsView() {
  const on = useMembersOn(), me = useMember(), log = useKey<LawsLog>("bp_laws", NO_LAWS);
  const [course, setCourse] = useState<Course | null>(null), [bad, setBad] = useState<unknown>(null), [again, setAgain] = useState(0);
  const hash = useSyncExternalStore(onHash, () => location.hash, () => "");
  const [picks, setPicks] = useState<Record<string, number>>({});
  const signedIn = on && !!me;
  useEffect(() => {
    if (!signedIn) return;
    let here = true;
    laws().then((c) => here && setCourse(c), (e) => here && setBad(e));
    return () => { here = false; };
  }, [signedIn, again]);
  if (!on || me === null) return <Shut text="The course opens with membership." />;
  if (bad && !course) return bad instanceof MembersError && (bad.why === "members" || bad.why === "signin") ? <Shut text={said(bad)} /> : <div role="alert"><h1 className="mb-4 text-[2.6rem]">{LAWS.title}</h1><p className="mb-5">{said(bad)}</p><button type="button" className={buttonClass()} onClick={() => { setBad(null); setAgain(again + 1); }}>Try again</button></div>;
  if (!course || !log) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const at = whereAt(course, hash);
  return <><List c={course} log={log} />{at && <Player key={at.page.id} c={course} at={at} log={log} picks={picks} onPick={(k, i) => setPicks((p) => ({ ...p, [k]: i }))} />}</>;
}
const Shut = ({ text }: { text: string }) => <div><h1 className="mb-4 text-[2.6rem] lg:text-[3.4rem]">{LAWS.title}</h1><p className="max-w-[56ch]">{LAWS.line} {LAWS.size}</p><p className="mb-6 mt-3 text-ink-muted">{text}</p><ButtonLink href="/join?to=%2Flaws%2F">Membership</ButtonLink></div>;

function List({ c, log }: { c: Course; log: LawsLog }) {
  const last = c.pages.find((p) => p.id === log.last && log.at[p.id]), isDone = (p: LawPage) => log.done.includes(p.id), all = c.pages.filter((p) => p.law), n = all.filter(isDone).length;
  const next = last && !isDone(last) ? last : c.pages.find((p) => !isDone(p));
  const open = next?.ch && next.ch <= c.chapters.length ? next.ch : 1;
  const row = (p: LawPage) => (
    <li key={p.id}>
      <a href={`#${p.id}`} className="flex h-full min-h-[92px] items-stretch overflow-hidden rounded-card bg-surface-muted hover:bg-line">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!!(p.law || p.case) && <img src={asset(painting(p))} alt="" loading="lazy" className="w-24 shrink-0 object-cover" />}
        <span className="flex flex-1 flex-col justify-center p-4"><span className="flex items-center gap-2 font-semibold">{isDone(p) && <Check size={17} className="shrink-0 text-accent" aria-label="Done" />}{p.name}</span><span className="text-[0.95rem] text-ink-muted">{p.line}</span></span>
      </a>
    </li>
  );
  const lone = (ch: (x: number) => boolean) => <ul className="grid gap-3">{c.pages.filter((p) => ch(p.ch)).map(row)}</ul>;
  return (
    <>
      <h1 className="text-[2.6rem] lg:text-[3.8rem]">{LAWS.title}</h1>
      <p className="mt-4 max-w-[58ch] text-[1.1rem]">{LAWS.line}</p>
      <p className="mt-2 text-ink-muted">{c.minutes} minutes a law, two laws a week, about {c.hours} hours in all.{n > 0 && ` ${n} of ${all.length} done.`}</p>
      {next && <a href={next === last ? log.at[next.id] : `#${next.id}`} className={buttonClass("primary", "mb-8 mt-6 w-full sm:w-auto")}>{next === last ? "Continue" : log.done.length ? "Next" : "Start"}: {next.name}</a>}
      {lone((x) => x < 1)}
      <div className="my-3 grid gap-3">
        {c.chapters.map((t, i) => (
          <details key={t} open={i + 1 === open} className="group rounded-card bg-surface px-5">
            <summary className="flex min-h-[72px] cursor-pointer flex-col justify-center py-3"><span className="text-[0.95rem] text-ink-muted">Weeks {i * 2 + 1} and {i * 2 + 2}</span><span className="font-display text-[1.7rem] font-bold uppercase leading-none">{t}</span></summary>
            <ul className="grid gap-3 pb-5 lg:grid-cols-2">{c.pages.filter((p) => p.ch === i + 1).map(row)}</ul>
          </details>
        ))}
      </div>
      {lone((x) => x > c.chapters.length)}
    </>
  );
}

function Player({ c, at, log, picks, onPick }: { c: Course; at: NonNullable<ReturnType<typeof whereAt>>; log: LawsLog; picks: Record<string, number>; onPick: (k: string, i: number) => void }) {
  useActiveTime(true);
  const { page, view, all, i } = at, s = all[i], end = i === all.length - 1, x = s.step;
  const ask = x.b.find((b) => b[0] === "ask"), skip = ask && picks[ask[1] as string] === undefined;
  const on = end ? `#${page.id}/done` : all[i + 1].href, back = view === "step" ? (i ? all[i - 1].href : "") : log.at[page.id] ?? `#${page.id}`;
  const close = useCallback(() => { history.pushState(null, "", location.pathname); dispatchEvent(new HashChangeEvent("hashchange")); }, []);
  useEffect(() => {
    if (view === "step") saveLaws((l) => (l.last === page.id && l.at[page.id] === s.href ? l : { ...l, last: page.id, at: { ...l.at, [page.id]: s.href } }));
    if (view === "done") saveLaws((l) => (l.done.includes(page.id) ? l : { ...l, done: [...l.done, page.id] }));
  }, [page.id, s.href, view]);
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = was; }; }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || /^(TEXTAREA|INPUT)$/.test((e.target as HTMLElement).tagName)) return;
      if (e.key === "Escape") close();
      if (view === "step" && e.key === "ArrowRight") location.hash = on;
      if (view === "step" && e.key === "ArrowLeft" && back) location.hash = back;
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [view, on, back, close]);
  const nextPage = c.pages[c.pages.indexOf(page) + 1], turn = !end && all[i + 1].part !== s.part && PARTS.find(([k]) => k === all[i + 1].part)?.[1];
  const art = <img src={asset(painting(page))} alt={page.alt ?? ""} className="aspect-[16/10] max-h-[190px] w-full rounded-card object-cover object-[50%_30%] md:aspect-[4/5] md:max-h-[min(56dvh,520px)] md:w-auto md:max-w-[40vw]" />; // eslint-disable-line @next/next/no-img-element
  return (
    <div role="dialog" aria-modal="true" aria-label={page.name} className="fixed inset-0 z-50 flex flex-col bg-bg">
      <header className="mx-auto w-full max-w-[1040px] px-5 pt-[max(env(safe-area-inset-top),6px)]">
        <div className="flex items-center gap-2"><button type="button" onClick={close} aria-label="Close" className="-ml-3 grid size-12 shrink-0 place-items-center rounded-full"><X size={24} aria-hidden /></button><p className="truncate font-semibold">{page.name}</p></div>
        {view === "step" && <>
          {page.law && <nav aria-label="Parts of this law" className="mb-2 grid grid-cols-4 gap-1.5">{PARTS.map(([k, name]) => <a key={k} href={all.find((y) => y.part === k)!.href} aria-current={k === s.part ? "step" : undefined} className={`grid min-h-11 place-items-center rounded-control font-semibold ${k === s.part ? "bg-surface-muted ring-2 ring-inset ring-accent" : "bg-surface text-ink-muted"}`}>{name}</a>)}</nav>}
          <div role="progressbar" aria-label="Steps" aria-valuemin={1} aria-valuemax={s.of} aria-valuenow={s.n} className="flex gap-1">{Array.from({ length: s.of }, (_, k) => <span key={k} className={`h-1.5 flex-1 rounded-full ${k < s.n ? "bg-accent" : "bg-line"}`} />)}</div>
        </>}
      </header>
      <div key={view + s.href} data-step={view === "step" ? s.href : view} className="flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto flex min-h-full w-full max-w-[1040px] flex-col justify-center px-5 py-4">
          {view === "done" ? (
            <div className="mx-auto grid w-full max-w-[620px] gap-4">
              <h1 className="text-[2.6rem]">{page.law ? `${page.name}, done` : "Done"}</h1>
              {page.law && <p className="text-[1.1rem]">Now use it at work for five days. That’s where it becomes yours.</p>}
              {nextPage && <a href={`#${nextPage.id}`} className={buttonClass()}>Next: {nextPage.name}</a>}
              {page.extras && <a href={`#${page.id}/extras`} className={buttonClass("secondary")}>Extras, for when it’s hard</a>}
              <button type="button" onClick={close} className={buttonClass("ghost")}>All 24 laws</button>
            </div>
          ) : view === "extras" ? (
            <div className="mx-auto grid w-full max-w-[720px] gap-3 self-start">
              <h1 className="text-[2.6rem]">Extras</h1><p>You don’t have to read this. Come back when it’s hard, and open one.</p>
              {page.extras!.map((g) => <section key={g.h} className="grid gap-2.5"><h2 className="mt-4 text-[1.7rem]">{g.h}</h2>{g.p && <p className="text-ink-muted">{g.p}</p>}{g.items.map((t) => <details key={t.t} className="rounded-card bg-surface px-4"><summary className="min-h-12 cursor-pointer py-3">{t.sign && <span className="block text-ink-muted">{t.sign}</span>}<strong>{t.t}</strong></summary><div className="grid gap-3 pb-4"><Blocks b={t.b} id={page.id} picks={picks} onPick={onPick} /></div></details>)}</section>)}
            </div>
          ) : x.cover ? (
            <div className="grid items-center gap-5 md:grid-cols-[auto_1fr] md:gap-10">{art}<div className="grid gap-3"><p className="text-ink-muted">{c.chapters[page.ch - 1]}, week {page.week}</p><h1 className="text-[2.8rem] lg:text-[4rem]">{page.name}</h1><p className="text-[1.15rem]">{page.line}</p><p className="text-ink-muted">{c.minutes} minutes, in small steps. Stop anywhere. It remembers your place.</p></div></div>
          ) : x.pic ? (
            <div className="grid items-center gap-4 md:grid-cols-[auto_1fr] md:gap-10">{art}<div className="grid gap-3"><Blocks b={x.b} id={page.id} picks={picks} onPick={onPick} /></div></div>
          ) : <div className={`mx-auto grid w-full gap-3.5 ${x.b.some((b) => b[0] === "draw") ? "max-w-[900px]" : "max-w-[720px]"}`}><Blocks b={x.b} id={page.id} picks={picks} onPick={onPick} /></div>}
        </div>
      </div>
      <footer className="border-t border-line pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between gap-3 px-5 py-2.5">
          {back ? <a href={back} className={buttonClass("secondary", "min-w-[104px]")}>Back</a> : <button type="button" onClick={close} className={buttonClass("secondary", "min-w-[104px]")}>All laws</button>}
          {view === "step" && <><span className="text-ink-muted">{s.n} of {s.of}</span><a href={on} className={buttonClass("primary", "min-w-[104px]")}>{end ? "Finish" : skip ? "Skip" : turn ? `On to ${turn}` : i ? "Next" : "Start"}</a></>}
        </div>
      </footer>
    </div>
  );
}
