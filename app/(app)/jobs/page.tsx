import { JobsView } from "@/components/jobs/JobsView";
import { Page } from "@/components/shell/Page";

export const metadata = { title: "Find the job" };

export default function JobsScreen() {
  return (
    <Page>
      <JobsView />
    </Page>
  );
}
