import Link from "next/link";
import { Free, Section, WayIn } from "@/components/free/Shell";
import { lessonPath, lessons } from "@/lib/free";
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
      <p className="max-w-[60ch] text-[1.1rem]">Each page gives you the short answer, words you can use, and how it differs if you grew up in India, China, Germany, Japan or South Korea.</p>
      {LEVELS.map(([level, title]) => (
        <Section key={level} title={title}>
          <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">{all.filter((l) => l.level === level).map((l) => <li key={l.item}><Link href={lessonPath(l.item)} prefetch={false} className="font-semibold underline decoration-line decoration-2 underline-offset-4 hover:decoration-accent">{l.q}</Link></li>)}</ul>
        </Section>
      ))}
      <WayIn title="Reading it won’t change Monday" text="In the app you practice each one, out loud, in about ten minutes." />
    </Free>
  );
}
