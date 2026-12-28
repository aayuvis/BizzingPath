import { LibraryView } from "@/components/library/LibraryView";
import { LIBRARY } from "@/components/library/nav";
import { Page } from "@/components/shell/Page";
import { SubNav } from "@/components/shell/SubNav";

export const metadata = { title: "Library" };

export default function LibraryScreen() {
  return (
    <Page title="Library">
      <SubNav label="Library" items={LIBRARY} at="/library" />
      <LibraryView />
    </Page>
  );
}
