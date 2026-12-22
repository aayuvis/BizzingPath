import type { MetadataRoute } from "next";
import { BASE } from "@/lib/base";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Uprooters Club",
    short_name: "Uprooters",
    description: "The unwritten rules of American work nobody tells you.",
    start_url: `${BASE}/today/`,
    scope: `${BASE}/`,
    display: "standalone",
    background_color: "#0A0B0D",
    theme_color: "#0A0B0D",
    icons: [
      { src: `${BASE}/brand/icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${BASE}/brand/icon-512.png`, sizes: "512x512", type: "image/png" },
      { src: `${BASE}/brand/icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
