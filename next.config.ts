import { existsSync, readdirSync } from "node:fs";
import type { NextConfig } from "next";

/**
 * A static site, like every Bizzing app: `next build` writes out/, and
 * deploy.sh publishes it to gh-pages → https://uprootersclub.com/.
 * Nothing runs on a server; the user's lens and place live on the device.
 *
 * BASE_PATH: "" everywhere now that we have our own domain; a sub-path (e.g. "/BizzingPath") still works.
 * ADMIN_BUILD=1 adds the internal content browser (files named *.admin.tsx);
 * it is never in the published site, because the site is public.
 */
const basePath = process.env.BASE_PATH ?? "";
const admin = process.env.ADMIN_BUILD === "1" || process.env.NODE_ENV !== "production";

/** The guides (*.guides.tsx) are built only when there is one to show: a static site cannot have a room with nothing in it. */
const dir = process.env.GUIDES ?? "data/guides";
const guides = existsSync(dir) && readdirSync(dir).some((f) => f.endsWith(".json"));

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  pageExtensions: [...(admin ? ["admin.tsx"] : []), ...(guides ? ["guides.tsx"] : []), "tsx", "ts"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
