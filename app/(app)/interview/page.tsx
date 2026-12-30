import { HIDDEN } from "@/lib/ld";
import { InterviewView } from "@/components/interview/InterviewView";
import { Page } from "@/components/shell/Page";

export const metadata = { title: "Your interview", robots: HIDDEN };

export default function InterviewScreen() {
  return (
    <Page>
      <InterviewView />
    </Page>
  );
}
