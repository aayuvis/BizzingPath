/**
 * Hands out the films and cartoons from the bucket (Cloudflare R2), so the website doesn't have to carry them.
 * Only files listed in data/watch/media.json (npx tsx scripts/media.ts). One that isn't in the bucket yet is fetched
 * once from the repository, kept, and handed out from then on: a new film needs no upload and no key.
 */
import list from "../../data/watch/media.json";

interface Piece { body: ReadableStream | null; size: number }
/** The three things used of a bucket. */
export interface Bucket {
  get(key: string, o?: { range: { offset: number; length: number } }): Promise<Piece | null>;
  put(key: string, body: ReadableStream, o?: { httpMetadata: { contentType: string } }): Promise<{ size: number }>;
  delete(key: string): Promise<void>;
}
export interface MediaEnv { MEDIA?: Bucket; MEDIA_SOURCE?: string }
type List = Record<string, [version: string, size: number]>;

/** "bytes=0-1", "bytes=500-", "bytes=-500" → the piece asked for; null for the whole file; "no" when it can't be had. */
export function piece(h: string | null, size: number): { offset: number; length: number } | null | "no" {
  const m = /^bytes=(\d*)-(\d*)$/.exec(h ?? "");
  if (!m || (!m[1] && !m[2])) return null;
  const offset = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return offset > end || offset >= size ? "no" : { offset, length: end - offset + 1 };
}

export async function media(req: Request, env: MediaEnv, go: typeof fetch = (u, i) => fetch(u, i), files: List = list as unknown as List): Promise<Response> {
  const head: Record<string, string> = { "access-control-allow-origin": "*", "access-control-allow-headers": "range", "access-control-expose-headers": "content-range, content-length", "cross-origin-resource-policy": "cross-origin", "x-content-type-options": "nosniff" };
  const no = (status: number, more = {}) => new Response(null, { status, headers: { ...head, "cache-control": "no-store", ...more } });
  if (req.method === "OPTIONS") return no(204, { "access-control-max-age": "86400" });
  if (req.method !== "GET" && req.method !== "HEAD") return no(405);
  const name = new URL(req.url).pathname.replace(/^\/media\//, "");
  if (!Object.hasOwn(files, name)) return no(404);
  if (!env.MEDIA) return no(503);
  const [version, size] = files[name], key = `${version}/${name}`, etag = `"${version}"`;
  const type = name.endsWith(".mp4") ? "video/mp4" : "audio/mpeg";
  // A day in the viewer's own browser; after that it asks, and the answer is one short line unless the film changed.
  Object.assign(head, { "content-type": type, "cache-control": "public, max-age=86400", "accept-ranges": "bytes", etag });
  if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: head });
  const if_ = req.headers.get("if-range"), part = piece(if_ && if_ !== etag ? null : req.headers.get("range"), size);
  if (part === "no") return no(416, { "content-range": `bytes */${size}` });
  const say = (body: BodyInit | null) => new Response(body, { status: part ? 206 : 200, headers: { ...head, "content-length": String(part ? part.length : size), ...(part ? { "content-range": `bytes ${part.offset}-${part.offset + part.length - 1}/${size}` } : {}) } });
  if (req.method === "HEAD") return say(null);
  const take = () => env.MEDIA!.get(key, part ? { range: part } : undefined);
  try {
    let got = await take();
    if (!got && env.MEDIA_SOURCE) {
      const r = await go(`${env.MEDIA_SOURCE}/${name}`);
      if (!r.ok || !r.body) return no(502);
      const kept = await env.MEDIA.put(key, r.body, { httpMetadata: { contentType: type } });
      if (kept.size !== size) { await env.MEDIA.delete(key); return no(502); } // cut short, or not this version yet
      got = await take();
    }
    return got ? say(got.body) : no(404);
  } catch {
    return no(502);
  }
}
