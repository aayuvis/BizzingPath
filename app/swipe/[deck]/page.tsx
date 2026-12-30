import { HIDDEN } from "@/lib/ld";
import { DeckFeed } from "@/components/feed/Feed";
import { DECKS, type DeckId } from "@/lib/feed";
import { feedFilms } from "@/lib/films";

export const metadata = { title: "Swipe", robots: HIDDEN };
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(DECKS).map((deck) => ({ deck }));

export default async function DeckPage({ params }: { params: Promise<{ deck: string }> }) {
  const deck = (await params).deck as DeckId;
  return <DeckFeed id={deck} films={deck === "watch" ? feedFilms() : []} />;
}
