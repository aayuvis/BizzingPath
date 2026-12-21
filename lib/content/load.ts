/**
 * Server-side loaders for content/. Every read is validated with its schema,
 * so a hand-edited or stale JSON file fails loudly instead of rendering wrong.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import { Framework, LessonPack, PackIndex, type LevelKey } from "./schemas";

const ROOT = join(process.cwd(), "content");

const readJson = (rel: string) => JSON.parse(readFileSync(join(ROOT, rel), "utf8"));

export const loadFramework = cache(() => Framework.parse(readJson("framework.json")));

export const loadIndex = cache(() => PackIndex.parse(readJson("index.json")));

export const PACK_ID = /^(IN|CN|DE|JP|KR)-(L[0-4]|AD)-(\d\.\d{1,2}|A\d)$/;

export const loadPack = cache((id: string) => {
  const m = PACK_ID.exec(id);
  if (!m) return null;
  try {
    return LessonPack.parse(readJson(`packs/${m[1]}/${m[2]}/${id}.json`));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
});

export const loadReport = cache(() => readFileSync(join(ROOT, "_report.md"), "utf8"));

export const LEVEL_LABEL: Record<LevelKey, string> = {
  L0: "Level 0 · Landing",
  L1: "Level 1 · Contributor",
  L2: "Level 2 · Career",
  L3: "Level 3 · Manager",
  L4: "Level 4 · Executive",
  AD: "American door",
};

export const LENS_LABEL = { IN: "India", CN: "China", DE: "Germany", JP: "Japan", KR: "South Korea" } as const;

import { levelLive } from "../flags";
import { LEVELS as ALL_LEVELS, type Lens as LensT, type LessonPack as Pack } from "./schemas";

/** The packs on a user's Path for one lens, in framework order, live levels only (American door excluded). */
export const loadPath = cache((lens: LensT): Pack[] => {
  const idx = loadIndex();
  return ALL_LEVELS.filter((l) => l !== "AD" && levelLive(l))
    .flatMap((l) => idx.filter((p) => p.lens === lens && p.level === l))
    .map((p) => loadPack(p.id)!)
    .filter(Boolean);
});
