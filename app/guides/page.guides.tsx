import Link from "next/link";
import { Free, Tiles, WayIn } from "@/components/free/Shell";
import { guidePath, guideTile, guides } from "@/lib/free";
import { crumbs, list, meta } from "@/lib/ld";

const TITLE = "Guides to working in America";
export const metadata = meta({ title: TITLE, path: "/guides/", description: "Plain guides for professionals who moved to the US: disagreeing with a boss, asking for a raise, reading feedback and getting promoted." });

export default function Guides() {
  const all = guides();
  return (
    <Free wide ld={[crumbs(["Home", "/"], ["Guides", "/guides/"]), list(TITLE, all.map((g) => ({ name: g.q, path: guidePath(g.slug) })))]} trail={[["Home", "/"], ["Guides"]]}>
      <h1 className="mb-4 text-[2.8rem] lg:text-[3.8rem]">{TITLE}</h1>
      <p className="max-w-[60ch] text-[1.1rem]">A guide takes one big situation from start to finish: what to do, in what order, and words you can use tomorrow.</p>
      <p className="mb-8 mt-3 max-w-[60ch] text-ink-muted">Only have a minute? <Link href="/lessons/" className="font-semibold text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-accent">A lesson</Link> is one skill at a time.</p>
      <Tiles items={all.map(guideTile)} />
      <WayIn title="Practice it before you need it" text="Every guide here has a lesson in the app, with a conversation to rehearse." />
    </Free>
  );
}
