/** Lists the films and cartoons the server may hand out, with a version and a size: data/watch/media.json. Run it after adding or changing one. */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

export function mediaList(): Record<string, [string, number]> {
  const names = readdirSync("public/watch", { recursive: true }).map((f) => String(f).replace(/\\/g, "/")).filter((f) => /\.mp[34]$/.test(f)).sort();
  return Object.fromEntries(names.map((f) => { const b = readFileSync(`public/watch/${f}`); return [`watch/${f}`, [createHash("sha256").update(b).digest("hex").slice(0, 16), b.length]]; }));
}
if (process.argv[1]?.endsWith("media.ts")) {
  const l = mediaList();
  writeFileSync("data/watch/media.json", `{\n${Object.entries(l).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n")}\n}\n`);
  console.log(Object.keys(l).length, "files,", Math.round(Object.values(l).reduce((n, [, s]) => n + s, 0) / 1e6), "MB");
}
