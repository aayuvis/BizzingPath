import { LessonsView } from "@/components/library/LessonsView";
import { LIBRARY } from "@/components/library/nav";
import { Page } from "@/components/shell/Page";
import { SubNav } from "@/components/shell/SubNav";

export const metadata = { title: "Lessons" };

export default function LessonsScreen() {
  return (
    <Page title="Library">
      <SubNav label="Library" items={LIBRARY} at="/library/lessons" />
      <LessonsView />
    </Page>
  );
}
