import { ProgramView } from "@/components/library/ProgramView";
import { Page } from "@/components/shell/Page";
import { programById, PROGRAMS } from "@/lib/library";

export const dynamicParams = false;
export const generateStaticParams = () => PROGRAMS.map((p) => ({ id: p.id }));
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: programById((await params).id)?.title };
}

/** A program (they were called journeys, and the address stays: it is in people's links). */
export default async function ProgramScreen({ params }: { params: Promise<{ id: string }> }) {
  return <Page><ProgramView program={programById((await params).id)!} /></Page>;
}
