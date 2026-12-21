import type { NextConfig } from "next";

/**
 * A static site, like every Bizzing app: `next build` writes out/, and
 * app/deploy.sh publishes it to gh-pages → https://aayuvis.github.io/BizzingPath/.
 * Nothing runs on a server; the user's lens and place live on the device.
 *
 * BASE_PATH: "/BizzingPath" for Pages (deploy.sh sets it), "" for local and e2e.
 * ADMIN_BUILD=1 adds the internal content browser (files named *.admin.tsx);
 * it is never in the published site, because the site is public.
 */
const basePath = process.env.BASE_PATH ?? "";
const admin = process.env.ADMIN_BUILD === "1" || process.env.NODE_ENV !== "production";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  pageExtensions: admin ? ["admin.tsx", "tsx", "ts"] : ["tsx", "ts"],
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
