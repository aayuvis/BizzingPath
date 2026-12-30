import { Free, Section, Tiles, WayIn } from "@/components/free/Shell";
import { videoPath, videos } from "@/lib/free";
import { crumbs, list, meta } from "@/lib/ld";

const TITLE = "Free videos about working in America";
export const metadata = meta({ title: TITLE, path: "/videos/", description: "Short, free videos about working in America: meetings, small talk, feedback, promotions and leading a team. Each one comes with its full transcript." });
const SHELVES = [
  ["real", "They uprooted first", "Real people who moved to America before us, and one thing each of them did that you can use."],
  ["funny", "Well, that was awkward", "A minute of office comedy, with one thing to say next time."],
  ["film", "The longer stories", "What goes wrong between two people at work, and what to say instead."],
] as const;

export default function Videos() {
  const all = videos();
  return (
    <Free wide ld={[crumbs(["Home", "/"], ["Videos", "/videos/"]), list(TITLE, all.map((v) => ({ name: v.title, path: videoPath(v.id) })))]} trail={[["Home", "/"], ["Videos"]]}>
      <h1 className="mb-4 text-[2.8rem] lg:text-[3.8rem]">{TITLE}</h1>
      <p className="max-w-[60ch] text-[1.1rem]">{all.length} videos. Watch or listen here, or read the words if you can’t play sound.</p>
      {SHELVES.map(([kind, title, line]) => (
        <Section key={kind} title={title}>
          <p className="mb-5 text-ink-muted">{line}</p>
          <Tiles tall items={all.filter((v) => v.kind === kind).map((v) => ({ href: videoPath(v.id), title: v.title, line: v.line, img: v.img }))} />
        </Section>
      ))}
      <WayIn title="Watching is the easy part" text="In the app you practice the words out loud, until they come out by themselves." />
    </Free>
  );
}
