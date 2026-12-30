import type { MetadataRoute } from "next";
import { SITE } from "@/lib/base";

export const dynamic = "force-static";
/** Everyone may read, AI apps included: being quoted is how people find us. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE}/sitemap.xml` };
}
