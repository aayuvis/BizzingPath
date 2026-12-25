import { COACH_NEXT } from "@/components/coach/next";
import { MomentView } from "@/components/coach/MomentView";
import { Page } from "@/components/shell/Page";
import { SubNav } from "@/components/shell/SubNav";
import { momentOf, MOMENTS } from "@/lib/coach/moments";

type Props = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => MOMENTS.map(({ id }) => ({ id }));
export const generateMetadata = async ({ params }: Props) => ({ title: momentOf((await params).id)!.name });

export default async function MomentScreen({ params }: Props) {
  return (
    <Page title="Coach">
      <SubNav label="Coach" items={COACH_NEXT} at="/coach/up" />
      <MomentView id={(await params).id} />
    </Page>
  );
}
