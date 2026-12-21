import Link from "next/link";
import { Suspense } from "react";
import { io } from "next/cache";
import { Car, ChevronRight, Coffee, Mic, Timer, TrainFront, type LucideIcon } from "lucide-react";
import { Page, Card } from "@/components/shell/Page";
import { Hero } from "@/components/shell/Hero";
import { ButtonLink, Eyebrow } from "@/components/ui/Button";
import { Inline } from "@/components/content/Inline";
import { LENS_LABEL, LEVEL_LABEL, loadFramework, loadPath } from "@/lib/content/load";
import { currentLens } from "@/lib/prefs";
import { currentPosition } from "@/lib/progress";
import { compose, MOMENT_META, MOMENTS, type Moment, type Session } from "@/lib/sessions/compose";
import { buildScript, scriptSeconds } from "@/lib/sessions/drive";
import { dayNumber, pickForDay } from "@/lib/today";

export const metadata = { title: "Today" };

const ICON: Record<Moment, LucideIcon> = { two: Timer, coffee: Coffee, commute: TrainFront, drive: Car, evening: Mic };

/**
 * Today is one decision: how much time do you have? The hero carries the single
 * primary action (continue the next lesson); every moment below is a session
 * cut to fit that time from the same place on the Path.
 */
export default function Today() {
  return (
    <Suspense fallback={<Skeleton />}>
      <TodayBody />
    </Suspense>
  );
}

function Skeleton() {
  return (
    <Page hero={<Hero photo="photo-today"><div className="h-[168px]" /></Hero>}>
      <div className="h-64" />
    </Page>
  );
}

const mins = (s: number) => Math.max(1, Math.round(s / 60));

function contents(s: Session): string {
  const n = (k: string) => s.units.filter((u) => u.kind === k).length;
  const bits = [
    n("card") && `${n("card")} card${n("card") > 1 ? "s" : ""}`,
    n("phrase") && s.moment !== "drive" && `${n("phrase")} phrase`,
    n("quiz") && `${n("quiz")} question${n("quiz") > 1 ? "s" : ""}`,
    n("beforeAfter") && "1 rewrite",
    n("story") && s.moment !== "drive" && "a story",
    n("roleplay") && "a role-play",
    n("drill") && "a drill",
  ].filter(Boolean);
  if (s.moment === "drive") return `${s.packIds.length} lessons, read aloud`;
  return bits.join(" · ");
}

async function TodayBody() {
  await io();
  const lens = await currentLens();
  const path = loadPath(lens);
  const at = await currentPosition(path);
  const day = dayNumber();
  const cur = path.find((p) => p.id === at.packId)!;
  const n = path.indexOf(cur);
  const levelPacks = path.filter((p) => p.level === cur.level);
  const sessions = Object.fromEntries(MOMENTS.map((m) => [m, compose(m, path, at, day)])) as Record<Moment, Session>;
  const driveSecs = scriptSeconds(buildScript(sessions.drive, Object.fromEntries(path.map((p) => [p.id, p]))));
  const started = at.cardsDone > 0 || at.quizDone > 0;
  const rule = pickForDay(loadFramework().items.filter((i) => i.levelKey === cur.level), day);
  const phrase = cur.phrases.length ? cur.phrases[day % cur.phrases.length] : null;

  return (
    <Page
      hero={
        <Hero photo="photo-today">
          <p className="mb-3 flex items-center gap-2.5 text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#C9A45E]">
            <span aria-hidden className="h-px w-4 bg-[#C9A45E]" />
            {LEVEL_LABEL[cur.level]} · lesson {levelPacks.indexOf(cur) + 1} of {levelPacks.length}
          </p>
          <h1 className="mb-2 max-w-[24ch] text-[1.9rem] leading-tight text-white lg:text-[2.4rem]">{cur.title}</h1>
          <p className="mb-6 text-[#C4CDDD]">
            {started ? `You’re ${at.cardsDone} of ${cur.cards.length} cards in.` : `${cur.cards.length} cards, a story and ${cur.quiz.length} questions.`}
          </p>
          <ButtonLink href="/session/commute" className="w-full sm:w-auto">
            {started ? "Pick up where you left off" : "Start this lesson"} · {mins(sessions.commute.seconds)} min
          </ButtonLink>
        </Hero>
      }
    >
      <section aria-labelledby="moments" className="mb-10">
        <h2 id="moments" className="mb-1 text-[1.3rem]">How much time do you have?</h2>
        <p className="mb-4 text-ink-muted">Every option picks up from the same place on your path.</p>
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {(["two", "coffee", "drive", "evening"] as const).map((m) => {
            const Icon = ICON[m];
            const s = sessions[m];
            const secs = m === "drive" ? driveSecs : s.seconds;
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
                      <span className="tnum shrink-0 text-[0.85rem] text-ink-muted">{mins(secs)} min</span>
                    </span>
                    <span className="block text-[0.88rem] leading-snug text-ink-muted">{MOMENT_META[m].mode} · {contents(s)}</span>
                  </span>
                  <ChevronRight size={18} aria-hidden className="shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <Eyebrow className="mb-3">Today’s {rule.itemNoun.toLowerCase()} · {rule.id}</Eyebrow>
          <h3 className="mb-1.5 text-[1.2rem]">{rule.title}</h3>
          <p className="text-[0.92rem] text-ink-muted">{rule.frameworkName}</p>
        </Card>
        {phrase && (
          <Card>
            <Eyebrow className="mb-3">A line to use today</Eyebrow>
            <p className="font-display text-[1.15rem] leading-snug">“<Inline text={phrase.text} />”</p>
          </Card>
        )}
      </div>

      <p className="mt-8 text-[0.85rem] text-ink-muted">
        Lens: {LENS_LABEL[lens]} · lesson {n + 1} of {path.length} on your path ·{" "}
        <Link href="/me" className="underline underline-offset-2">change</Link>
      </p>
    </Page>
  );
}
