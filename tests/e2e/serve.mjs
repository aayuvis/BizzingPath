// Serves out/ the way GitHub Pages does: /x → /x/index.html, a missing file → 404.html.
// BASE mounts it under a sub-path (e.g. /BizzingPath) to check a Pages build.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const ROOT = join(process.cwd(), "out");
const BASE = process.env.BASE ?? "";
const PORT = Number(process.env.PORT ?? 3100);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webp": "image/webp", ".png": "image/png", ".ico": "image/x-icon", ".svg": "image/svg+xml", ".woff2": "font/woff2",
  ".mp3": "audio/mpeg", ".txt": "text/plain", ".webmanifest": "application/manifest+json" };

const isFile = async (p) => (await stat(p).catch(() => null))?.isFile();

createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  let path = decodeURIComponent(url.pathname);
  if (BASE && !path.startsWith(BASE)) return void res.writeHead(404).end();
  path = path.slice(BASE.length) || "/";
  let file = normalize(join(ROOT, path));
  if (!file.startsWith(ROOT)) return void res.writeHead(403).end();
  if (!(await isFile(file))) {
    if (await isFile(join(file, "index.html"))) {
      if (!path.endsWith("/")) return void res.writeHead(301, { location: BASE + path + "/" + url.search }).end();
      file = join(file, "index.html");
    } else if (await isFile(file + ".html")) file += ".html";
    else {
      res.writeHead(404, { "content-type": TYPES[".html"] });
      return void res.end(await readFile(join(ROOT, "404.html")).catch(() => "not found"));
    }
  }
  const body = await readFile(file), type = TYPES[extname(file)] ?? "application/octet-stream";
  const part = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? ""); // as Pages does: sound can be entered in the middle
  if (part) {
    const from = +part[1], to = part[2] ? Math.min(+part[2], body.length - 1) : body.length - 1;
    res.writeHead(206, { "content-type": type, "accept-ranges": "bytes", "content-range": `bytes ${from}-${to}/${body.length}`, "content-length": to - from + 1 });
    return void res.end(body.subarray(from, to + 1));
  }
  res.writeHead(200, { "content-type": type, "accept-ranges": "bytes", "content-length": body.length });
  res.end(body);
}).listen(PORT, () => console.log(`serving out/ at http://localhost:${PORT}${BASE}/`));
