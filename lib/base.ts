/** The site's sub-path on GitHub Pages ("" locally). next/link adds it itself; raw src/href need it. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Built for the iPhone and Android apps (mobile/build.sh): the pages and pictures are inside the app. */
export const APP = process.env.NEXT_PUBLIC_APP === "1";
/** Our address on the web, for links that leave the app. */
export const SITE = "https://uprootersclub.com";
/** Where films and cartoons are handed out from (server/members/media.ts). Unset, they are part of the site. */
const MEDIA = (process.env.NEXT_PUBLIC_MEDIA_URL ?? (process.env.NEXT_PUBLIC_APP === "1" ? "https://uprooters-members.bizzing.workers.dev/media" : "")).replace(/\/+$/, "");
/** A file of ours. In the apps, recordings come from the website: together they are far too big to carry. */
export const asset = (p: string) => (MEDIA && /^\/watch\/.+\.mp[34]$/.test(p) ? `${MEDIA}${p}` : APP && /\.mp[34]$/.test(p) ? `${SITE}${p}` : `${BASE}${p}`);
/** A link somebody else can open. */
export const shareUrl = (p: string) => (APP ? `${SITE}${p}` : `${location.origin}${BASE}${p}`);
