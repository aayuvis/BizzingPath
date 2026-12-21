import type { MetadataRoute } from "next";
import { BASE } from "@/lib/base";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BizzingPath",
    short_name: "BizzingPath",
    description: "The unwritten rules of American work nobody tells you.",
    start_url: `${BASE}/today/`,
    scope: `${BASE}/`,
    display: "standalone",
    background_color: "#0A1630",
    theme_color: "#0A1630",
    icons: [
      { src: `${BASE}/brand/icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${BASE}/brand/icon-512.png`, sizes: "512x512", type: "image/png" },
      { src: `${BASE}/brand/icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
