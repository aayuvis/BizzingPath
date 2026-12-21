/** The site's sub-path on GitHub Pages ("" locally). next/link adds it itself; raw src/href need it. */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const asset = (p: string) => `${BASE}${p}`;
