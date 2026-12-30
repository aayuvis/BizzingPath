import { meta } from "@/lib/ld";
import { LibraryView } from "@/components/library/LibraryView";
import { Page } from "@/components/shell/Page";

export const metadata = meta({ title: "Courses", path: "/library/", description: "12 courses for professionals who moved to the US: your first months, being heard, promotion, interviews and leading an American team." });

export default function LibraryScreen() {
  return (
    <Page>
      <LibraryView />
    </Page>
  );
}
