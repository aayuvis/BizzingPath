/**
 * Seals the 24 Laws course for the members' server (server/members/laws.ts). The course itself stays in docs/private (gitignored).
 *   npx tsx scripts/seal-laws.ts   reads docs/private/laws/app.json, writes public/members/laws.bin and data/laws/sealed.json
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { sha } from "../server/members/laws";

const RSA = { name: "RSA-OAEP", hash: "SHA-256" } as const;
/** wrapped key (384) + iv (12) + the gzipped course under AES-GCM */
export async function seal(course: string, pub: JsonWebKey): Promise<ArrayBuffer> {
  const k = await crypto.subtle.importKey("jwk", pub, RSA, false, ["encrypt"]);
  const raw = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
  const aes = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]);
  const parts = [await crypto.subtle.encrypt(RSA, k, raw), iv, await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aes, gzipSync(course, { level: 9 }))];
  return new Blob(parts as BlobPart[]).arrayBuffer();
}
async function main() {
  const course = readFileSync("docs/private/laws/app.json", "utf8");
  JSON.parse(course);
  const r = await fetch("https://uprooters-members.bizzing.workers.dev/laws-key");
  if (!r.ok) throw new Error(`the server has no key yet: ${r.status}`);
  const box = await seal(course, (await r.json()) as JsonWebKey), id = await sha(box);
  mkdirSync("public/members", { recursive: true });
  writeFileSync("public/members/laws.bin", Buffer.from(box));
  writeFileSync("data/laws/sealed.json", `${JSON.stringify({ id })}\n`);
  console.log(id, box.byteLength);
}
if (process.argv[1]?.endsWith("seal-laws.ts")) main().catch((e) => { console.error(e); process.exit(1); });
