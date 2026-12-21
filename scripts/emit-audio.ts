/** Writes public/audio/index.json: the recordings that exist (prebuild). */
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";

mkdirSync("public/audio", { recursive: true });
const ids = readdirSync("public/audio").filter((f) => /^[a-z0-9]+\.mp3$/.test(f)).map((f) => f.slice(0, -4)).sort();
writeFileSync("public/audio/index.json", JSON.stringify(ids));
console.log(`audio: ${ids.length} clips`);
