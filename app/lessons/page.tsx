import Link from "next/link";
import { Free, Tiles, WayIn } from "@/components/free/Shell";
import { guides, lessonPath, lessonTile, lessons } from "@/lib/free";
import { crumbs, list, meta } from "@/lib/ld";

const TITLE = "Working in America: the questions, answered";
export const metadata = meta({ title: TITLE, path: "/lessons/", description: "Short answers to what professionals ask about working in America: speaking up, saying no, feedback, promotions, salary and leading a US team." });
const LEVELS = [
  ["Landing", "Your first months"], ["Contributor", "Doing the work, and being heard"], ["Career", "Pay, promotion and a name for yourself"], ["Manager", "Leading an American team"], ["Executive", "Running the place"],
] as const;

export default function Lessons() {
  const all = lessons();
  return (
    <Free wide ld={[crumbs(["Home", "/"], ["Lessons", "/lessons/"]), list(TITLE, all.map((l) => ({ name: l.q, path: lessonPath(l.item) })))]} trail={[["Home", "/"], ["Lessons"]]}>
      <h1 className="mb-4 text-[2.8rem] lg:text-[3.8rem]">{TITLE}</h1>
      <p className="max-w-[60ch] text-[1.1rem]">One question, one skill. Read the short answer free: what to do, words you can use, and how it differs if you grew up in India, China, Germany, Japan or South Korea. Then practice it in the app.</p>
      {guides().length > 0 && <p className="mt-3 max-w-[60ch] text-ink-muted">Want a whole situation, start to finish? <Link href="/guides/" className="font-semibold text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-accent">Read a guide</Link>.</p>}
      <nav aria-label="Levels" className="no-bar -mx-5 mt-7 flex gap-2 overflow-x-auto px-5">{LEVELS.map(([level]) => <a key={level} href={`#${level.toLowerCase()}`} className="grid min-h-11 shrink-0 place-items-center rounded-full bg-surface-muted px-4 font-bold hover:bg-line">{level}</a>)}</nav>
      {LEVELS.map(([level, title]) => (
        <section key={level} id={level.toLowerCase()} className="mt-10 scroll-mt-6"><h2 className="mb-4 text-[1.9rem]">{title}</h2><Tiles items={all.filter((l) => l.level === level).map(lessonTile)} /></section>
      ))}
      <WayIn title="Reading it won’t change Monday" text="In the app you practice each one, out loud, in about ten minutes." />
    </Free>
  );
}
