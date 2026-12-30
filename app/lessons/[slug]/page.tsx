import Image from "next/image";
import { Free, Say, Section, Short, Table, Tiles, WayIn } from "@/components/free/Shell";
import { asset } from "@/lib/base";
import { lessonPath, lessons, videoPath, videosOf } from "@/lib/free";
import { by, crumbs, meta, short, url } from "@/lib/ld";

export const dynamicParams = false;
export const generateStaticParams = () => lessons().map((l) => ({ slug: l.slug }));
type Props = { params: Promise<{ slug: string }> };
const get = async (p: Props["params"]) => { const { slug } = await p; return lessons().find((l) => l.slug === slug)!; };

export async function generateMetadata({ params }: Props) {
  const l = await get(params);
  return meta({ title: l.q, description: short(l.a), path: lessonPath(l.item), image: l.img, type: "article" });
}

export default async function LessonFront({ params }: Props) {
  const l = await get(params), path = lessonPath(l.item), page = url(path), clips = videosOf(l.item).slice(0, 4);
  const abroad = l.countries.filter((c) => c.lens !== "US"), us = l.countries.find((c) => c.lens === "US"), rows = abroad.filter((c) => c.rows.length).map((c) => [c.name, c.rows[0][0], c.rows[0][1]]);
  const same = lessons().filter((x) => x.level === l.level), at = same.indexOf(l), next = [1, 2, 3, 4].map((n) => same[(at + n) % same.length]);
  return (
    <Free
      ld={[
        crumbs(["Home", "/"], ["Lessons", "/lessons/"], [l.title, path]),
        // One question and its answer; the rest of the page is the lesson it comes from.
        { "@type": ["Article", "LearningResource"], "@id": `${page}#lesson`, headline: l.q, name: l.title, description: short(l.a), abstract: l.a, image: [url(l.img)], url: page, mainEntityOfPage: page, learningResourceType: "Lesson", educationalUse: "Professional development", teaches: l.inside, ...by },
        { "@type": "FAQPage", mainEntity: [{ "@type": "Question", name: l.q, acceptedAnswer: { "@type": "Answer", text: l.a } }] },
      ]}
      trail={[["Home", "/"], ["Lessons", "/lessons/"], [l.title]]}
    >
      <article>
        <h1 className="mb-6 text-[2.5rem] lg:text-[3.4rem]">{l.q}</h1>
        <Short>{l.a}</Short>
        <span className="relative mt-8 block aspect-[16/9] overflow-hidden rounded-card"><Image src={asset(l.img)} alt="" fill unoptimized priority className="object-cover object-[50%_25%]" /></span>
        {l.phrases.length > 0 && <Section title="Say it like this"><Say lines={l.phrases} /></Section>}
        {l.pairs.map((p) => <Section key={p.before} title="Before and after"><Table head={["Instead of", "Try"]} rows={[[p.before, p.after]]} /></Section>)}
        <Section title="It depends on where you learned to work">
          {rows.length > 0 && <div className="mb-8"><Table head={["If you grew up in", "Back home", "In the US"]} rows={rows} /></div>}
          {abroad.map((c) => <div key={c.lens} className="mb-6"><h3 className="mb-2 text-[1.3rem]">{c.name}: {c.title.replace(/\.$/, "")}</h3><p>{c.text}</p></div>)}
          {us && <div className="mb-6"><h3 className="mb-2 text-[1.3rem]">If you grew up here: {us.title.replace(/\.$/, "")}</h3><p>{us.text}</p></div>}
          <p className="text-[0.92rem] text-ink-muted">These are patterns many people describe, not rules about anyone. You know your own office best.</p>
        </Section>
        {clips.length > 0 && <Section title="See it happen"><Tiles tall items={clips.map((v) => ({ href: videoPath(v.id), title: v.title, line: v.line, img: v.img }))} /></Section>}
        <Section title="What’s in the full lesson">
          <ul className="list-disc pl-5 marker:text-accent">{l.inside.map((x) => <li key={x} className="mb-1.5">{x}</li>)}</ul>
          {l.practice && <p className="mt-4"><b>Then you practice:</b> {l.practice}</p>}
        </Section>
      </article>
      <WayIn title="Practice it before you need it" text={`“${l.title}” is one of ${lessons().length} lessons. Tell us where you are today and we’ll put them in the right order for you.`} />
      <Section title="Read next"><Tiles items={next.map((x) => ({ href: lessonPath(x.item), title: x.q, img: x.img }))} /></Section>
    </Free>
  );
}
