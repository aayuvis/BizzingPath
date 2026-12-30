import Image from "next/image";
import Link from "next/link";
import { Faq, Free, Say, Section, Short, Table, Tiles, WayIn } from "@/components/free/Shell";
import { asset } from "@/lib/base";
import { guidePath, guides, lessonPath, lessons, videoPath, videos } from "@/lib/free";
import { by, crumbs, faq, meta, url } from "@/lib/ld";

export const dynamicParams = false;
export const generateStaticParams = () => guides().map((g) => ({ slug: g.slug }));
type Props = { params: Promise<{ slug: string }> };
const get = async (p: Props["params"]) => { const { slug } = await p; return guides().find((g) => g.slug === slug)!; };

export async function generateMetadata({ params }: Props) {
  const g = await get(params);
  return meta({ title: g.q, description: g.description, path: guidePath(g.slug), image: g.img, type: "article" });
}

export default async function GuidePage({ params }: Props) {
  const g = await get(params), path = guidePath(g.slug), page = url(path);
  const deeper = lessons().filter((l) => g.lessons.includes(l.item)), clips = g.videos.map((id) => videos().find((v) => v.id === id)!);
  const day = new Date(`${g.updated}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  return (
    <Free
      ld={[
        crumbs(["Home", "/"], ["Guides", "/guides/"], [g.q, path]),
        { "@type": "Article", "@id": `${page}#guide`, headline: g.q, description: g.description, abstract: g.answer, image: [url(g.img)], datePublished: g.date, dateModified: g.updated, url: page, mainEntityOfPage: page, ...by },
        faq([{ q: g.q, a: g.answer }, ...g.faq]),
      ]}
      trail={[["Home", "/"], ["Guides", "/guides/"], [g.q]]}
    >
      <article>
        <h1 className="mb-3 text-[2.5rem] lg:text-[3.4rem]">{g.q}</h1>
        <p className="mb-6 text-[0.9rem] text-ink-muted">By Uprooters Club · Updated <time dateTime={g.updated}>{day}</time></p>
        <Short>{g.answer}</Short>
        <span className="relative mt-8 block aspect-[16/9] overflow-hidden rounded-card"><Image src={asset(g.img)} alt="" fill unoptimized priority className="object-cover object-[50%_25%]" /></span>
        {g.sections.map((s) => (
          <Section key={s.h} title={s.h}>
            {s.p?.map((p) => <p key={p} className="mb-4">{p}</p>)}
            {s.list && <ul className="mb-4 list-disc pl-5 marker:text-accent">{s.list.map((x) => <li key={x} className="mb-1.5">{x}</li>)}</ul>}
            {s.table && <div className="mb-4"><Table {...s.table} /></div>}
            {s.say && <Say lines={s.say} />}
          </Section>
        ))}
        <Faq items={g.faq} />
      </article>
      <WayIn title="Now practice it" text="Reading helps. Saying it out loud once, before the real conversation, helps more. That’s what the app is for." />
      <Section title="Go deeper"><ul className="flex flex-col gap-2">{deeper.map((l) => <li key={l.item}><Link href={lessonPath(l.item)} className="font-semibold underline decoration-line decoration-2 underline-offset-4 hover:decoration-accent">{l.q}</Link></li>)}</ul></Section>
      {clips.length > 0 && <Section title="See it happen"><Tiles tall items={clips.map((v) => ({ href: videoPath(v.id), title: v.title, line: v.line, img: v.img }))} /></Section>}
    </Free>
  );
}
