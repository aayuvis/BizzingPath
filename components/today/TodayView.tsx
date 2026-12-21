"use client";
import Link from "next/link";
import { Car, ChevronRight, Coffee, Mic, Timer, type LucideIcon } from "lucide-react";
import { ButtonLink, Eyebrow } from "@/components/ui/Button";
import { Inline } from "@/components/content/Inline";
import { LENS_LABEL, LEVEL_LABEL } from "@/lib/content/labels";
import { compose, MOMENT_META, MOMENTS, type Moment, type Session } from "@/lib/sessions/compose";
import { buildScript, scriptSeconds } from "@/lib/sessions/drive";
import { dayNumber, pickForDay } from "@/lib/today";
import { usePath } from "@/lib/usePath";

export type Rule = { id: string; title: string; itemNoun: string; frameworkName: string; levelKey: string };

const ICON: Partial<Record<Moment, LucideIcon>> = { two: Timer, coffee: Coffee, drive: Car, evening: Mic };
const mins = (s: number) => Math.max(1, Math.round(s / 60));

function contents(s: Session): string {
  if (s.moment === "drive") return `${s.packIds.length} lessons, read aloud`;
  const n = (k: string) => s.units.filter((u) => u.kind === k).length;
  return [
    n("card") && `${n("card")} card${n("card") > 1 ? "s" : ""}`,
    n("phrase") && `${n("phrase")} phrase`,
    n("quiz") && `${n("quiz")} question${n("quiz") > 1 ? "s" : ""}`,
    n("beforeAfter") && "1 rewrite",
    n("story") && "a story",
    n("roleplay") && "a role-play",
    n("drill") && "a drill",
  ]
    .filter(Boolean)
    .join(" · ");
}

/** The hero's words and its one primary action. */
export function TodayHero() {
  const s = usePath();
  if (!s.ready) return <div className="h-[168px]" aria-busy="true" />;
  const { path, at } = s;
  const cur = path.find((p) => p.id === at.packId)!;
  const levelPacks = path.filter((p) => p.level === cur.level);
  const started = at.cardsDone > 0 || at.quizDone > 0;
  const commute = compose("commute", path, at);
  return (
    <>
      <p className="mb-3 flex items-center gap-2.5 text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#C9A45E]">
        <span aria-hidden className="h-px w-4 bg-[#C9A45E]" />
        {LEVEL_LABEL[cur.level]} · lesson {levelPacks.indexOf(cur) + 1} of {levelPacks.length}
      </p>
      <h1 className="mb-2 max-w-[24ch] text-[1.9rem] leading-tight text-white lg:text-[2.4rem]">{cur.title}</h1>
      <p className="mb-6 text-[#C4CDDD]">
        {started ? `You’re ${at.cardsDone} of ${cur.cards.length} cards in.` : `${cur.cards.length} cards, a story and ${cur.quiz.length} questions.`}
      </p>
      <ButtonLink href="/session/commute" className="w-full sm:w-auto">
        {started ? "Pick up where you left off" : "Start this lesson"} · {mins(commute.seconds)} min
      </ButtonLink>
    </>
  );
}

/** "How much time do you have?" and the day's rule and line. */
export function TodayBody({ rules }: { rules: Rule[] }) {
  const s = usePath();
  if (!s.ready)
    return s.error ? <p className="text-ink-muted">Couldn’t load your lessons ({s.error}). Check your connection and reload.</p> : <div className="h-[420px]" aria-busy="true" />;
  const { lens, path, at } = s;
  const day = dayNumber();
  const cur = path.find((p) => p.id === at.packId)!;
  const sessions = Object.fromEntries(MOMENTS.map((m) => [m, compose(m, path, at, day)])) as Record<Moment, Session>;
  const driveSecs = scriptSeconds(buildScript(sessions.drive, Object.fromEntries(path.map((p) => [p.id, p]))));
  const levelRules = rules.filter((r) => r.levelKey === cur.level);
  const rule = levelRules.length ? pickForDay(levelRules, day) : null;
  const phrase = cur.phrases.length ? cur.phrases[day % cur.phrases.length] : null;

  return (
    <>
      <section aria-labelledby="moments" className="mb-10">
        <h2 id="moments" className="mb-1 text-[1.3rem]">How much time do you have?</h2>
        <p className="mb-4 text-ink-muted">Every option picks up from the same place on your path.</p>
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {(["two", "coffee", "drive", "evening"] as const).map((m) => {
            const Icon = ICON[m]!;
            const ss = sessions[m];
            return (
              <li key={m} className="min-w-0">
                <Link
                  href={`/session/${m}`}
                  className="group flex min-h-[84px] items-center gap-4 rounded-card border border-line bg-surface p-4 transition-colors hover:border-accent focus-visible:border-accent"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-control bg-lens-tint text-accent">
                    <Icon size={22} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold">{MOMENT_META[m].label}</span>
                      <span className="tnum shrink-0 text-[0.85rem] text-ink-muted">{mins(m === "drive" ? driveSecs : ss.seconds)} min</span>
                    </span>
                    <span className="block text-[0.88rem] leading-snug text-ink-muted">{MOMENT_META[m].mode} · {contents(ss)}</span>
                  </span>
                  <ChevronRight size={18} aria-hidden className="shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {rule && (
          <section className="rounded-card border border-line bg-surface p-5">
            <Eyebrow className="mb-3">Today’s {rule.itemNoun.toLowerCase()} · {rule.id}</Eyebrow>
            <h3 className="mb-1.5 text-[1.2rem]">{rule.title}</h3>
            <p className="text-[0.92rem] text-ink-muted">{rule.frameworkName}</p>
          </section>
        )}
        {phrase && (
          <section className="rounded-card border border-line bg-surface p-5">
            <Eyebrow className="mb-3">A line to use today</Eyebrow>
            <p className="font-display text-[1.15rem] leading-snug">“<Inline text={phrase.text} />”</p>
          </section>
        )}
      </div>

      <p className="mt-8 text-[0.85rem] text-ink-muted">
        Lens: {LENS_LABEL[lens]} · lesson {path.indexOf(cur) + 1} of {path.length} on your path ·{" "}
        <Link href="/me" className="underline underline-offset-2">change</Link>
      </p>
    </>
  );
}
