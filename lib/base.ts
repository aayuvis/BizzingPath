/** The site's sub-path on GitHub Pages ("" locally). next/link adds it itself; raw src/href need it. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Built for the iPhone and Android apps (mobile/build.sh): the pages and pictures are inside the app. */
export const APP = process.env.NEXT_PUBLIC_APP === "1";
/** Our address on the web, for links that leave the app. */
export const SITE = "https://uprootersclub.com";
/** A file of ours. In the apps, recordings and videos come from the website: together they are far too big to carry. */
export const asset = (p: string) => (APP && /\.mp[34]$/.test(p) ? `${SITE}${p}` : `${BASE}${p}`);
/** A link somebody else can open. */
export const shareUrl = (p: string) => (APP ? `${SITE}${p}` : `${location.origin}${BASE}${p}`);
