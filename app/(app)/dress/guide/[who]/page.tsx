import { HIDDEN } from "@/lib/ld";
import { GuideView } from "@/components/dress/GuideView";
import { Page } from "@/components/shell/Page";
import type { Who } from "@/lib/dress/guide";

export const dynamicParams = false;
export const generateStaticParams = () => [{ who: "men" }, { who: "women" }];
export const metadata = { title: "The styling guide", robots: HIDDEN };

export default async function GuideScreen({ params }: { params: Promise<{ who: string }> }) {
  const { who } = await params;
  return <Page><GuideView key={who} who={who as Who} /></Page>;
}
