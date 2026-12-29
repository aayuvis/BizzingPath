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

export const metadata: Metadata = {
  title: { default: "Uprooters Club", template: "%s · Uprooters Club" },
  description: "The unwritten rules of American work nobody tells you.",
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
        <UpdateBanner />
        <Invite />
        <Counter />
      </body>
    </html>
  );
}
