/** public/version.json — the build id the UpdateBanner compares against. */
import { writeFileSync } from "node:fs";
writeFileSync("public/version.json", JSON.stringify({ build: process.env.NEXT_PUBLIC_BUILD_ID ?? "dev" }) + "\n");
