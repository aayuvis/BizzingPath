// The private review page for the films, from the app's own components and styles. Usage: node tools/watch/page.mjs <entry.tsx> <out dir>
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
import { compile } from "@tailwindcss/node"; import { Scanner } from "@tailwindcss/oxide";
const [entry, out] = process.argv.slice(2); const root = process.cwd();
execFileSync("node_modules/.bin/esbuild", [entry, "--bundle", "--minify", "--format=esm", "--jsx=automatic", "--define:process.env.NODE_ENV=\"production\"", "--tsconfig=tsconfig.json", `--outfile=${out}/page.js`], { stdio: "inherit" });
const css = await compile(fs.readFileSync("app/globals.css", "utf8"), { base: path.join(root, "app"), onDependency() {} });
const found = new Scanner({ sources: [{ base: path.join(root, "components/watch"), pattern: "**/*", negated: false }] }).scan();
fs.writeFileSync(`${out}/page.css`, `:root{--font-display-face:"Barlow Condensed";--font-sans-face:"Inter Tight"}\n` + css.build(found));
