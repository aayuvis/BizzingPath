import { SITE } from "@/lib/base";
import { WHAT } from "@/lib/what";
import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter_Tight } from "next/font/google";
import "./globals.css";
import { Gate } from "@/components/members/Gate";
import { Invite } from "@/components/members/Invite";
import { Counter } from "@/components/shell/Counter";
import { UpdateBanner } from "@/components/shell/UpdateBanner";

// next/font self-hosts the files at build time: no request to a font CDN at run time.
const sans = Inter_Tight({ variable: "--font-sans-face", subsets: ["latin"], display: "swap" });
const display = Barlow_Condensed({ variable: "--font-display-face", subsets: ["latin"], weight: ["600", "700", "800"], display: "swap" });

const ABOUT = `${WHAT.line} ${WHAT.language.text} ${WHAT.career.text}`;
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: `Uprooters Club: ${WHAT.title.charAt(0).toLowerCase()}${WHAT.title.slice(1)}`, template: "%s · Uprooters Club" },
  description: ABOUT,
  openGraph: { siteName: "Uprooters Club", title: WHAT.title, description: ABOUT, images: ["/brand/share.png"] },
  applicationName: "Uprooters Club",
  appleWebApp: { capable: true, title: "Uprooters Club", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0A0B0D",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full bg-bg text-ink">
        <Gate>{children}</Gate>
        {/* On a phone with a notch, the page scrolls under this and not under the clock. */}
        <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-30 h-[env(safe-area-inset-top)] bg-bg" />
        <UpdateBanner />
        <Invite />
        <Counter />
      </body>
    </html>
  );
}
