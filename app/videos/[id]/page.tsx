import Image from "next/image";
import Link from "next/link";
import { Free, Section, Tiles, WayIn } from "@/components/free/Shell";
import { ButtonLink } from "@/components/ui/Button";
import { asset } from "@/lib/base";
import { lessonPath, lessons, videoPath, videos, type FreeVideo } from "@/lib/free";
import { by, crumbs, iso, meta, short, url, type Ld } from "@/lib/ld";

export const dynamicParams = false;
export const generateStaticParams = () => videos().map((v) => ({ id: v.id }));
type Props = { params: Promise<{ id: string }> };
const get = async (p: Props["params"]) => { const { id } = await p; return videos().find((v) => v.id === id)!; };
/** What it is about, in its own words: its line, then how it opens. */
const about = (v: FreeVideo) => short(`${v.line} ${v.words.slice(0, 6).map((w) => w.text).join(" ")}`);
const full = (x: string) => (x.startsWith("/") ? url(x) : x);
const spoken = (v: FreeVideo) => v.words.map((w) => (w.who ? `${w.who}: ${w.text}` : w.text)).join(" ");

export async function generateMetadata({ params }: Props) {
  const v = await get(params);
  return meta({ title: `${v.title} (video and transcript)`, description: about(v), path: videoPath(v.id), image: v.img, type: "video.other" });
}

export default async function VideoPage({ params }: Props) {
  const v = await get(params), cut = v.kind === "film";
  const about_ = lessons().filter((l) => v.lessons.includes(l.item)), more = videos().filter((x) => x.id !== v.id && x.lessons.some((i) => v.lessons.includes(i))).slice(0, 4);
  const page = url(videoPath(v.id)), mins = Math.max(1, Math.round(v.dur / 60));
  const base = { name: v.title, description: about(v), thumbnailUrl: [url(v.img)], uploadDate: `${v.date}T12:00:00-08:00`, transcript: spoken(v), url: page, mainEntityOfPage: page, ...by };
  // A video with a file of its own is a VideoObject. A film that only plays in our player is its sound and its words.
  const ld: Ld = v.file
    ? { "@type": "VideoObject", "@id": `${page}#video`, ...base, contentUrl: full(asset(v.file)), duration: iso(v.fileSecs!), ...(cut && { transcript: undefined, abstract: spoken(v) }) }
    : { "@type": "AudioObject", "@id": `${page}#sound`, ...base, contentUrl: full(asset(v.sound!)), encodingFormat: "audio/mpeg", duration: iso(v.dur) };
  return (
    <Free ld={[crumbs(["Home", "/"], ["Videos", "/videos/"], [v.title, videoPath(v.id)]), ld]} trail={[["Home", "/"], ["Videos", "/videos/"], [v.title]]}>
      <article>
        <h1 className="mb-3 text-[2.6rem] lg:text-[3.4rem]">{v.title}</h1>
        <p className="mb-6 text-[1.15rem]">{v.line}</p>
        {v.file
          ? <video controls playsInline preload="none" poster={asset(v.img)} src={asset(v.file)} className="mx-auto aspect-[9/16] max-h-[78dvh] w-auto max-w-full rounded-card bg-night" />
          : <div className="flex flex-col gap-4"><Link href={`/watch/?film=${v.id}`} aria-label={`Watch ${v.title}`} className="relative mx-auto block aspect-[4/5] w-full max-w-[420px] overflow-hidden rounded-card"><Image src={asset(v.img)} alt="" fill unoptimized priority className="object-cover" /></Link><audio controls preload="none" src={asset(v.sound!)} className="w-full" /></div>}
        {cut && <p className="mt-5"><ButtonLink href={`/watch/?film=${v.id}`} variant="secondary">Watch the film ({mins} min)</ButtonLink></p>}
        <Section title="What is said">
          <div className="flex flex-col gap-3">{v.words.map((w, i) => <p key={i}>{w.who && <b className="text-accent">{w.who}: </b>}{w.text}</p>)}</div>
        </Section>
        {v.ask && (
          <Section title="What would you say?">
            <p className="mb-4 text-[1.1rem]">{v.ask.q}</p>
            <ul className="flex flex-col gap-3">{v.ask.opts.map(([say, read], i) => <li key={say} className={`rounded-card bg-surface p-4 ${i === v.ask!.ans ? "border-l-4 border-accent" : ""}`}><p className="font-semibold">{say}</p><p className="mt-1 text-ink-muted">{i === v.ask!.ans && <b className="text-ink">Works best. </b>}{read}</p></li>)}</ul>
          </Section>
        )}
        {about_.length > 0 && <Section title="Go deeper"><ul className="flex flex-col gap-2">{about_.map((l) => <li key={l.item}><Link href={lessonPath(l.item)} className="font-semibold underline decoration-line decoration-2 underline-offset-4 hover:decoration-accent">{l.q}</Link></li>)}</ul></Section>}
        {(v.note || v.sources.length > 0) && <Section title={v.sources.length ? "Where this comes from" : "Keep in mind"}>{v.note && <p className="mb-3">{v.note}</p>}<ul className="flex flex-col gap-1 text-[0.95rem] text-ink-muted">{v.sources.map((s) => <li key={s}>{s}</li>)}</ul></Section>}
        <p className="mt-8 text-[0.9rem] text-ink-muted">{v.kind === "real" ? "A real person. The story comes from public records; the pictures are illustrations." : v.kind === "funny" ? "The people in it are made up." : "Some scenes are dramatized, and most of the people in the stories are made up."} Pictures and voices are made with AI.</p>
      </article>
      <WayIn title="Now say it out loud" text="You’ve heard how it goes. In the app you practice your own version, before the real conversation." />
      {more.length > 0 && <Section title="Watch next"><Tiles tall items={more.map((x) => ({ href: videoPath(x.id), title: x.title, img: x.img }))} /></Section>}
    </Free>
  );
}
