"use client";
import { useCallback, useEffect, useState } from "react";
import { Check, Ear } from "lucide-react";
import { Search, X } from "lucide-react";
import { BANK, DAYS, type Day, type Sound, type Word } from "@/lib/accent/data";
import { EMPTY, heardWell, known, said, setFor, type AccentLog } from "@/lib/accent/plan";
import { saveAccent, useKey } from "@/lib/lesson/state";
import { LENS_LABEL } from "@/lib/content/labels";
import { LENSES } from "@/lib/content/schemas";
import { useLens } from "@/lib/store";
import { dayNumber } from "@/lib/today";
import { Stat } from "@/components/ui/Button";
import { AccentDay } from "@/components/course/AccentDay";
import { CourseDays, CourseHero } from "@/components/course/CourseHero";
import { NO_COURSE, type CourseLog } from "@/lib/course-log";
import { Beats } from "./Beats";
import { EarDrill } from "./EarDrill";
import { WordRun } from "./WordRun";

export function AccentView({ photo }: { photo: React.ReactNode }) {
  const mine = useLens();
  const [other, setLens] = useState<(typeof LENSES)[number] | null>(null);
  const log = useKey<AccentLog>("bp_accent", EMPTY);
  const [run, setRun] = useState<Word[] | null>(null);
  const [drill, setDrill] = useState<Sound | null>(null);
  const [group, setGroup] = useState(BANK.words[0].group);
  const course = useKey<CourseLog>("bp_course", NO_COURSE), [lesson, setLesson] = useState<Day | null>(null);
  const [lib, setLib] = useState<typeof import("@/lib/accent/library") | null>(null), [text, setText] = useState("");
  useEffect(() => void import("@/lib/accent/library").then(setLib, () => {}), []); // no signal: the course's own words are here already
  const close = useCallback(() => { setRun(null); setDrill(null); setLesson(null); }, []);
  const open = useCallback((id: string | null) => setLesson(DAYS.find((d) => d.id === id) ?? null), []);
  useEffect(() => { const id = new URLSearchParams(location.search).get("step"); queueMicrotask(() => open(id)); }, [open]); // a program opens its own day
  if (!mine || !log || !course) return <div className="min-h-[80dvh]" aria-busy="true" />;
  const lens = other ?? mine;
  const day = dayNumber();
  const every = lib?.ALL ?? BANK.words, groups = [...new Set(every.map((w) => w.group))], found = text.trim() ? (lib?.find(text) ?? []) : null;
  const sounds = [...BANK.order[lens], ...BANK.sounds.map((s) => s.key).filter((k) => !BANK.order[lens].includes(k))].map((k) => BANK.sounds.find((s) => s.key === k)!);
  const today = setFor(lens, log, day);
  return (
    <>
      <CourseHero id="accent" done={course.accent ?? {}} today={day} photo={photo} open={open} />

      <button type="button" onClick={() => { const box = document.getElementById("find-word")!; box.focus({ preventScroll: true }); box.scrollIntoView({ block: "center" }); }} className="mt-4 flex min-h-12 w-full items-center gap-3 rounded-full border border-line bg-surface px-4 text-left text-ink-muted hover:bg-surface-muted lg:max-w-[420px]"><Search size={19} aria-hidden />Find a word or phrase</button>

      <h2 className="mb-3 mt-9 text-[1.7rem]">I learned English in</h2>
      <div role="group" aria-label="I learned English in" className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5">
        {LENSES.map((l) => <button key={l} type="button" aria-pressed={l === lens} onClick={() => setLens(l)} className={`min-h-11 shrink-0 rounded-full px-4 font-bold ${l === lens ? "bg-ink text-bg" : "bg-surface-muted"}`}>{LENS_LABEL[l]}</button>)}
      </div>

      <CourseDays id="accent" done={course.accent ?? {}} open={open} />

      <h2 className="mb-3 mt-9 text-[1.7rem]">Five work words</h2>
      <button type="button" onClick={() => setRun(today)} className="w-full rounded-card bg-surface p-5 text-left hover:bg-surface-muted">
        <span className="flex flex-wrap items-center gap-1.5">{today.map((w) => <span key={w.word} className="rounded-full bg-surface-muted px-3 py-1 text-[0.95rem] font-semibold">{w.word}</span>)}</span>
        <span className="mt-4 block font-bold text-accent">Say five words · 3 min</span>
      </button>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Stat value={every.filter((w) => known(log, w.word)).length} unit={`/${every.length.toLocaleString("en-US")}`} label="Words known" />
        <Stat value={sounds.filter((s) => s.pairs.length && (log.ear[s.key] ?? 0) >= 7).length} unit={`/${sounds.filter((s) => s.pairs.length).length}`} label="Sounds you hear" />
      </div>

      <h2 className="mb-3 mt-9 text-[1.7rem]">Train your ear</h2>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {sounds.map((s, i) => {
          const best = log.ear[s.key];
          return (
            <li key={s.key}>
              <button type="button" onClick={() => setDrill(s)} className={`flex h-full min-h-[132px] w-full flex-col justify-between rounded-card p-4 text-left ${i < 2 ? "bg-lens-tint ring-1 ring-accent/60" : "bg-surface hover:bg-surface-muted"}`}>
                <span className="flex items-start justify-between"><span className="text-[0.92rem] text-ink-muted">{s.pairs[0]?.join(" · ") ?? "One tip"}</span>{best !== undefined ? <span className="stat text-[1.4rem] text-accent">{best}/8</span> : <Ear size={18} aria-hidden className="shrink-0 text-accent" />}</span>
                <span className="font-display text-[1.6rem] font-bold uppercase leading-none">{s.title}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <h2 className="mb-3 mt-9 text-[1.7rem]">Every word and phrase</h2>
      <label className="relative mb-3 block lg:max-w-[420px]">
        <span className="sr-only">Find a word</span><Search size={19} aria-hidden className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input id="find-word" type="text" inputMode="search" value={text} maxLength={40} autoComplete="off" autoCapitalize="none" placeholder="Find a word" onChange={(e) => setText(e.target.value)} className="min-h-12 w-full rounded-full border border-line bg-surface pl-11 pr-12 text-[1rem]" />
        {text && <button type="button" aria-label="Clear" onClick={() => setText("")} className="absolute right-0.5 top-0.5 grid size-11 place-items-center rounded-full"><X size={19} aria-hidden /></button>}
      </label>
      {found ? <p role="status" className="mb-3 text-ink-muted">{found.length ? `${found.length} found` : lib ? "Not here yet. Try a shorter word." : "Looking…"}</p> : <div role="group" aria-label="Topic" className="no-bar -mx-5 mb-3 flex gap-2 overflow-x-auto px-5">
        {groups.map((g) => <button key={g} type="button" aria-pressed={g === group} onClick={() => setGroup(g)} className={`min-h-11 shrink-0 rounded-full px-4 font-bold ${g === group ? "bg-ink text-bg" : "bg-surface-muted"}`}>{g}</button>)}
      </div>}
      <ul aria-label="Words" className="grid gap-2 lg:grid-cols-2">
        {(found?.slice(0, 40) ?? every.filter((w) => w.group === group)).map((w) => (
          <li key={w.word}>
            <button type="button" onClick={() => setRun([w])} className="flex h-full min-h-[68px] w-full flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-card bg-surface px-4 py-3 text-left hover:bg-surface-muted">
              <span className="flex min-w-0 items-center gap-2 font-semibold">{known(log, w.word) && <Check size={17} className="shrink-0 text-accent" aria-label="Known" />}{w.word}</span>
              <Beats say={w.say} stress={w.stress} size="sm" />
            </button>
          </li>
        ))}
      </ul>
      {run && <WordRun words={run} lens={lens} onSaid={(w) => saveAccent((l) => said(l, w, day))} onClose={close} />}
      {lesson && <AccentDay key={lesson.id} day={lesson} lens={lens} log={log} today={day} onClose={close} />}
      {drill && <EarDrill sound={drill} onDone={(n) => saveAccent((l) => heardWell(l, drill.key, n))} onClose={close} />}
    </>
  );
}
