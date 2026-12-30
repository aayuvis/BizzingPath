import { meta } from "@/lib/ld";
import { Start } from "@/components/onboarding/Start";

export const metadata = meta({ title: "Where are you today?", path: "/start/", description: "Eight taps, about two minutes: where you moved from, what you do, what’s bothering you at work. Then a plan of lessons in your order." });

export default function StartPage() {
  return <Start />;
}
