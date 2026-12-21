/**
 * Lesson ids contain a dot (IN-L0-0.3), so Next's router reads them as file names and asks
 * for lesson/<id>.txt instead of lesson/<id>/index.txt. Put a copy where it looks; without
 * it every tap into a lesson is a 404 and then a full page load.
 */
import { copyFileSync, existsSync, readdirSync } from "node:fs";

const dir = "out/lesson";
let n = 0;
for (const id of existsSync(dir) ? readdirSync(dir) : []) {
  if (!existsSync(`${dir}/${id}/index.txt`)) continue;
  copyFileSync(`${dir}/${id}/index.txt`, `${dir}/${id}.txt`);
  n++;
}
if (!n) throw new Error("postbuild: no lesson pages found in out/lesson");
console.log(`postbuild: ${n} lesson payloads copied`);
