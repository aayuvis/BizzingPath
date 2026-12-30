import { Free, Tiles, WayIn } from "@/components/free/Shell";
import { guidePath, guides } from "@/lib/free";
import { crumbs, list, meta } from "@/lib/ld";

const TITLE = "Guides to working in America";
export const metadata = meta({ title: TITLE, path: "/guides/", description: "Plain guides for professionals who moved to the US: disagreeing with a boss, asking for a raise, reading feedback and getting promoted." });

export default function Guides() {
  const all = guides();
  return (
    <Free wide ld={[crumbs(["Home", "/"], ["Guides", "/guides/"]), list(TITLE, all.map((g) => ({ name: g.q, path: guidePath(g.slug) })))]} trail={[["Home", "/"], ["Guides"]]}>
      <h1 className="mb-4 text-[2.8rem] lg:text-[3.8rem]">{TITLE}</h1>
      <p className="mb-8 max-w-[60ch] text-[1.1rem]">The whole answer, with words you can use tomorrow.</p>
      <Tiles items={all.map((g) => ({ href: guidePath(g.slug), title: g.q, line: g.description, img: g.img }))} />
      <WayIn title="Practice it before you need it" text="Every guide here has a lesson in the app, with a conversation to rehearse." />
    </Free>
  );
}
