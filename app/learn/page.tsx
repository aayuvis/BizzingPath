import { Free, Tiles, WayIn } from "@/components/free/Shell";
import { guidePath, guides, guideTile, lessonPath, lessonTile, lessons } from "@/lib/free";
import { crumbs, list, meta } from "@/lib/ld";

const TITLE = "Working in America: the questions, answered";
export const metadata = meta({ title: TITLE, path: "/learn/", description: "Guides and short answers to what professionals ask about working in America: speaking up, saying no, feedback, promotions, salary and leading a US team." });
const LEVELS = [
  ["Landing", "Your first months"], ["Contributor", "Doing the work, and being heard"], ["Career", "Pay, promotion and a name for yourself"], ["Manager", "Leading an American team"], ["Executive", "Running the place"],
] as const;

/** Guides and lessons in one room (the owner, 1 Jan 2027). Each page keeps its own address; the two old lists lead here (scripts/postbuild.ts). */
export default function Learn() {
  const all = lessons(), big = guides();
  return (
    <Free wide ld={[crumbs(["Home", "/"], ["Learn", "/learn/"]), list(TITLE, [...big.map((g) => ({ name: g.q, path: guidePath(g.slug) })), ...all.map((l) => ({ name: l.q, path: lessonPath(l.item) }))])]} trail={[["Home", "/"], ["Learn"]]}>
      <h1 className="mb-4 text-[2.8rem] lg:text-[3.8rem]">{TITLE}</h1>
      <p className="max-w-[60ch] text-[1.1rem]">Read the answer free: what to do, words you can use, and how it differs if you grew up in India, China, Germany, Japan or South Korea. Then practice it in the app.</p>
      <nav aria-label="Jump to" className="no-bar -mx-5 mt-7 flex gap-2 overflow-x-auto px-5">{[...(big.length ? ["Guides"] : []), ...LEVELS.map(([level]) => level)].map((level) => <a key={level} href={`#${level.toLowerCase()}`} className="grid min-h-11 shrink-0 place-items-center rounded-full bg-surface-muted px-4 font-bold hover:bg-line">{level}</a>)}</nav>
      {big.length > 0 && <section id="guides" className="mt-10 scroll-mt-6"><h2 className="mb-2 text-[1.9rem]">Guides: a whole situation</h2><p className="mb-4 max-w-[60ch] text-ink-muted">From start to finish: what to do, and in what order.</p><Tiles items={big.map(guideTile)} /></section>}
      <h2 className="mb-2 mt-14 text-[1.9rem]">Lessons: one skill at a time</h2><p className="max-w-[60ch] text-ink-muted">A short answer to read now, and a few minutes of practice in the app.</p>
      {LEVELS.map(([level, title]) => (
        <section key={level} id={level.toLowerCase()} className="mt-8 scroll-mt-6"><h3 className="mb-4 text-[1.5rem]">{title}</h3><Tiles items={all.filter((l) => l.level === level).map(lessonTile)} /></section>
      ))}
      <WayIn title="Reading it won’t change Monday" text="In the app you practice each one, out loud, in a few minutes." />
    </Free>
  );
}
