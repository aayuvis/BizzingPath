import type { MetadataRoute } from "next";
import { guidePath, guides, lessonPath, lessons, videoPath, videos } from "@/lib/free";
import { url } from "@/lib/ld";

export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  const g = guides();
  return [
    ...["/", "/speak/", "/lessons/", "/videos/", ...(g.length ? ["/guides/"] : []), "/notes/", "/join/", "/start/", "/terms/", "/privacy/", "/delete/"].map((p) => ({ url: url(p) })),
    ...g.map((x) => ({ url: url(guidePath(x.slug)), lastModified: x.updated })),
    ...lessons().map((l) => ({ url: url(lessonPath(l.item)) })),
    ...videos().map((v) => ({ url: url(videoPath(v.id)), lastModified: v.date })),
  ];
}
