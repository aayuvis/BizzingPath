import { HIDDEN } from "@/lib/ld";
import { Moved } from "@/components/shell/Moved";

export const metadata = { title: "Coach", robots: HIDDEN };

export default function Old() {
  return <Moved to="/coach" name="Open Coach" />;
}
