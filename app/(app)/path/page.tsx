import { HIDDEN } from "@/lib/ld";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { Page } from "@/components/shell/Page";
import { PathView } from "@/components/path/PathView";
import { loadFramework } from "@/lib/content/load";
import { levelLive } from "@/lib/flags";
import { asset } from "@/lib/base";

export const metadata = { title: "Path", robots: HIDDEN };

const photo = (key: string) => {
  const name = `photo-${key.toLowerCase()}`;
  return existsSync(join(process.cwd(), "public/art", `${name}-sm.webp`)) ? asset(`/art/${name}-sm.webp`) : null;
};

export default function PathScreen() {
  const fw = loadFramework();
  const levels = fw.levels.map((lv) => ({ ...lv, live: levelLive(lv.key) && lv.key !== "AD", photo: photo(lv.key) }));
  return (
    <Page title="Your path">
      <PathView levels={levels} items={fw.items} />
    </Page>
  );
}
