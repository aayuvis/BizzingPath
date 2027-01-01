import { Free, Section, Tiles, WayIn } from "@/components/free/Shell";
import { videoPath, videos, videoTile } from "@/lib/free";
import { crumbs, list, meta } from "@/lib/ld";

const TITLE = "Free videos about working in America";
export const metadata = meta({ title: TITLE, path: "/videos/", description: "Short, free videos about working in America: meetings, small talk, feedback, promotions and leading a team. Each one comes with its full transcript." });
/** First: something to learn, something to laugh at, by turns (the owner, 1 Jan 2027). */
const FIRST = ["answer-first", "toon-how-are-you", "how-promotions-get-decided", "toon-quick", "ill-try", "toon-sandwich", "feedback-sixty-seconds", "toon-mute", "mentor-sponsor-coach", "toon-clarity", "up-subbarow", "toon-interrupt"];
const SHELVES = [
  ["film", "What goes wrong, and what to say", "Something goes wrong between two people at work. See why, and what to say instead."],
  ["real", "They uprooted first", "Real people who moved to America before us, and one thing each of them did that you can use."],
  ["funny", "Well, that was awkward", "A minute of office comedy, with one thing to say next time."],
] as const;

export default function Videos() {
  const all = videos();
  return (
    <Free wide ld={[crumbs(["Home", "/"], ["Videos", "/videos/"]), list(TITLE, all.map((v) => ({ name: v.title, path: videoPath(v.id) })))]} trail={[["Home", "/"], ["Videos"]]}>
      <h1 className="mb-4 text-[2.8rem] lg:text-[3.8rem]">{TITLE}</h1>
      <p className="max-w-[60ch] text-[1.1rem]">{all.length} videos. Watch or listen here, or read the words if you can’t play sound.</p>
      <Section title="Start here"><Tiles tall items={FIRST.map((i) => videoTile(all.find((v) => v.id === i)!))} /></Section>
      {SHELVES.map(([kind, title, line]) => (
        <Section key={kind} title={title}>
          <p className="mb-5 text-ink-muted">{line}</p>
          <Tiles tall items={all.filter((v) => v.kind === kind && !FIRST.includes(v.id)).map(videoTile)} />
        </Section>
      ))}
      <WayIn title="Watching is the easy part" text="In the app you practice the words out loud, until they come out by themselves." />
    </Free>
  );
}
