/**
 * Lesson ids contain a dot (IN-L0-0.3), so Next's router reads them as file names and asks
 * for lesson/<id>.txt instead of lesson/<id>/index.txt. Put a copy where it looks; without
 * it every tap into a lesson is a 404 and then a full page load.
 */
import { copyFileSync, existsSync, readdirSync, writeFileSync } from "node:fs";

const dir = "out/lesson";
let n = 0;
for (const id of existsSync(dir) ? readdirSync(dir) : []) {
  if (!existsSync(`${dir}/${id}/index.txt`)) continue;
  copyFileSync(`${dir}/${id}/index.txt`, `${dir}/${id}.txt`);
  n++;
}
if (!n) throw new Error("postbuild: no lesson pages found in out/lesson");
console.log(`postbuild: ${n} lesson payloads copied`);

/**
 * Guides and lessons share one list now, /learn/. Their two old lists may be saved or in a search result, and a
 * static site cannot answer 301: a page that moves on at once, and names the new address, is what search engines take for one.
 */
const to = "https://uprootersclub.com/learn/";
for (const old of ["guides", "lessons"]) {
  if (existsSync(`out/${old}`)) writeFileSync(`out/${old}/index.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Learn | Uprooters Club</title><link rel="canonical" href="${to}"><meta http-equiv="refresh" content="0; url=../learn/"></head><body><a href="../learn/">Guides and lessons are here now</a></body></html>\n`);
}
