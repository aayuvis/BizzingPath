/**
 * The 24 Laws course, for members only. This repository is public, so the course is in it only sealed
 * (public/members/laws.bin): an AES key wrapped with a public key whose other half never leaves the private bucket.
 * The first request for the public key makes the pair. Nothing to type into a dashboard.
 */
import sealed from "../../data/laws/sealed.json";

/** What is used of the bucket (the films' own, at addresses media.ts never hands out). */
interface Kept { arrayBuffer(): Promise<ArrayBuffer> }
export interface Box {
  get(key: string): Promise<Kept | null>;
  put(key: string, body: ArrayBuffer | string, o?: { onlyIf?: { etagDoesNotMatch: string } }): Promise<unknown>;
}
export interface LawsEnv { MEDIA?: Box; MEDIA_SOURCE?: string }
const PAIR = "private/laws-key.json", RSA = { name: "RSA-OAEP", hash: "SHA-256" } as const;
type Pair = { pub: JsonWebKey; own: JsonWebKey };
const text = (b: ArrayBuffer) => new TextDecoder().decode(b);

async function pair(box: Box, make: boolean): Promise<Pair | null> {
  const had = await box.get(PAIR);
  if (had) return JSON.parse(text(await had.arrayBuffer())) as Pair;
  if (!make) return null;
  const k = (await crypto.subtle.generateKey({ ...RSA, modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]) }, true, ["encrypt", "decrypt"])) as CryptoKeyPair;
  const p = { pub: await crypto.subtle.exportKey("jwk", k.publicKey), own: await crypto.subtle.exportKey("jwk", k.privateKey) };
  // Two at once: the first one written stays, and both read that one.
  await box.put(PAIR, JSON.stringify(p), { onlyIf: { etagDoesNotMatch: "*" } });
  const now = await box.get(PAIR);
  return now ? (JSON.parse(text(await now.arrayBuffer())) as Pair) : null;
}

/** The half anyone may have: with it a course can be sealed, and not opened. */
export async function lawsKey(env: LawsEnv): Promise<Response> {
  try {
    const p = env.MEDIA && (await pair(env.MEDIA, true));
    return p ? Response.json(p.pub, { headers: { "cache-control": "no-store" } }) : new Response(null, { status: 503 });
  } catch { return new Response(null, { status: 503 }); }
}

let open: { id: string; data: ArrayBuffer } | null = null;
/** The course, gzipped. Throws when it can't be had; handler.ts has checked who is asking. */
export async function laws(env: LawsEnv, go: (u: string) => Promise<Response>, id: string = sealed.id): Promise<ArrayBuffer> {
  if (open?.id === id) return open.data;
  if (!env.MEDIA || !id) throw new Error("no course");
  const key = `private/laws-${id}`;
  const had = await env.MEDIA.get(key);
  let box = had ? await had.arrayBuffer() : null;
  if (!box) {
    const r = await go(`${env.MEDIA_SOURCE}/members/laws.bin`);
    if (!r.ok) throw new Error(`course ${r.status}`);
    box = await r.arrayBuffer();
    if ((await sha(box)) !== id) throw new Error("course not this version yet");
    await env.MEDIA.put(key, box);
  }
  const p = await pair(env.MEDIA, false);
  if (!p) throw new Error("course key");
  const own = await crypto.subtle.importKey("jwk", p.own, RSA, false, ["decrypt"]);
  const aes = await crypto.subtle.importKey("raw", await crypto.subtle.decrypt(RSA, own, box.slice(0, 384)), "AES-GCM", false, ["decrypt"]);
  const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv: box.slice(384, 396) }, aes, box.slice(396));
  open = { id, data };
  return data;
}
export const sha = async (b: ArrayBuffer) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("");
/** For the release script: can this server open the course it is meant to have? Its version and nothing of what is in it. */
export async function lawsOk(env: LawsEnv, go: (u: string) => Promise<Response> = (u) => fetch(u)): Promise<Response> {
  const ok = await laws(env, go).then(() => true, () => false);
  return Response.json({ ok, id: sealed.id }, { status: ok ? 200 : 503, headers: { "cache-control": "no-store" } });
}
