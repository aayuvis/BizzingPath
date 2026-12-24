/** Which videos belong to which lesson (data/watch/links.json; the owner can change a line there). Pure. */
import LINKS from "../data/watch/links.json";

export const LINKED = LINKS as Record<string, string[]>;
/** Videos about a lesson: the ones made for it first. */
export function videosFor<T extends { id: string }>(item: string, all: T[]): T[] {
  const rank = (v: T) => LINKED[v.id]?.indexOf(item) ?? -1;
  return all.filter((v) => rank(v) >= 0).sort((a, b) => rank(a) - rank(b));
}
/** How many videos each lesson has. */
export const videoCount = (item: string) => Object.values(LINKED).filter((x) => x.includes(item)).length;
