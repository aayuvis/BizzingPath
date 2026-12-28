import { LibraryView } from "@/components/library/LibraryView";
import { Page } from "@/components/shell/Page";

export const metadata = { title: "Courses" };

export default function LibraryScreen() {
  return (
    <Page>
      <LibraryView />
    </Page>
  );
}
