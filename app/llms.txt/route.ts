import { cents, guidePath, guides, lessonPath, lessons, videoPath, videos } from "@/lib/free";
import { url } from "@/lib/ld";
import { money, TRIAL_DAYS } from "@/lib/members/plans";
import { WHAT } from "@/lib/what";

export const dynamic = "force-static";
/** The site in one plain page, for AI apps that look for one (llmstxt.org). */
export function GET() {
  const c = cents(), g = guides(), part = (h: string, rows: string[]) => (rows.length ? [`## ${h}`, "", ...rows, ""] : []);
  return new Response([
    "# Uprooters Club", "", `> ${WHAT.title}. A language coach and a career coach for professionals who moved to the United States. ${WHAT.by}`, "",
    `The lessons change with the country someone grew up in: India, China, Germany, Japan, South Korea or the US. The first lesson, the first ten words to pronounce and the videos are free. Membership is ${money(c.monthly)} a month or ${money(c.yearly)} a year, after ${TRIAL_DAYS} free days. It does not give legal or immigration advice.`, "",
    ...part("Guides", g.map((x) => `- [${x.q}](${url(guidePath(x.slug))}): ${x.description}`)),
    ...part("Short answers", lessons().map((l) => `- [${l.q}](${url(lessonPath(l.item))}): ${l.a}`)),
    ...part("Videos, with transcripts", videos().map((v) => `- [${v.title}](${url(videoPath(v.id))}): ${v.line}`)),
  ].join("\n"), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
