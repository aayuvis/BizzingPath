/** What a page says about itself to search engines and AI apps (schema.org). Pure. It may only repeat what the page shows. */
import { SITE } from "./base";
import { WHAT } from "./what";
import { SELLER, SUPPORT } from "./members/plans";

export type Ld = Record<string, unknown>;
export const url = (path: string) => `${SITE}${path}`;
const ORG = url("/#org"), WEB = url("/#site");
export const org = (): Ld => ({ "@type": "Organization", "@id": ORG, name: "Uprooters Club", legalName: SELLER, url: url("/"), email: SUPPORT, logo: { "@type": "ImageObject", url: url("/brand/icon-512.png"), width: 512, height: 512 }, description: WHAT.line });
export const site = (): Ld => ({ "@type": "WebSite", "@id": WEB, name: "Uprooters Club", url: url("/"), inLanguage: "en-US", publisher: { "@id": ORG } });
export const app = (cents: { monthly: number; yearly: number }): Ld => ({
  "@type": "WebApplication", "@id": url("/#app"), name: "Uprooters Club", url: url("/"), applicationCategory: "EducationalApplication", operatingSystem: "Any", inLanguage: "en-US",
  description: `${WHAT.title}. ${WHAT.language.text} ${WHAT.career.text}`, publisher: { "@id": ORG }, audience: { "@type": "Audience", audienceType: "Professionals who moved to the United States" },
  offers: [["Monthly", cents.monthly], ["Yearly", cents.yearly]].map(([name, c]) => ({ "@type": "Offer", name, price: (Number(c) / 100).toFixed(2), priceCurrency: "USD", url: url("/join/") })),
});
export const crumbs = (...c: [string, string][]): Ld => ({ "@type": "BreadcrumbList", itemListElement: c.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: url(path) })) });
export const list = (name: string, items: { name: string; path: string }[]): Ld => ({ "@type": "ItemList", name, numberOfItems: items.length, itemListElement: items.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, url: url(x.path) })) });
export const faq = (qa: { q: string; a: string }[]): Ld => ({ "@type": "FAQPage", mainEntity: qa.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
export const graph = (...nodes: Ld[]): Ld => ({ "@context": "https://schema.org", "@graph": [org(), site(), ...nodes] });
/** Seconds → PT1M10S. */
export const iso = (s: number) => { const n = Math.round(s), m = Math.floor(n / 60); return `PT${m ? `${m}M` : ""}${n % 60 || !m ? `${n % 60}S` : ""}`; };
export const by = { author: { "@id": ORG }, publisher: { "@id": ORG }, isPartOf: { "@id": WEB }, inLanguage: "en-US", isAccessibleForFree: true };
/** For a page's own search result: its address, its description and its picture. */
export const meta = (o: { title: string; description: string; path: string; image?: string; type?: "article" | "website" | "video.other" }) => ({
  title: o.title, description: o.description, alternates: { canonical: url(o.path) },
  openGraph: { title: o.title, description: o.description, url: url(o.path), siteName: "Uprooters Club", type: o.type ?? "website", images: [url(o.image ?? "/brand/share.png")] },
  twitter: { card: "summary_large_image" as const },
});
/** A screen of the app that only makes sense inside it. */
export const HIDDEN = { index: false, follow: true };
/** Cut at a sentence or a word, for a search result's two lines. */
export function short(text: string, n = 155): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= n) return t;
  const s = t.slice(0, n), dot = Math.max(s.lastIndexOf(". "), s.lastIndexOf("? "), s.lastIndexOf(".” "));
  return dot > n * 0.55 ? s.slice(0, dot + 1).trim() + (s[dot + 1] === "”" ? "”" : "") : `${s.slice(0, s.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`;
}
