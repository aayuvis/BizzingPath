import type { Metadata, Viewport } from "next";
import { Inter, Sora } from "next/font/google";
import "./globals.css";
import { UpdateBanner } from "@/components/shell/UpdateBanner";

// next/font self-hosts the files at build time: no request to a font CDN at run time.
const sans = Inter({ variable: "--font-sans-face", subsets: ["latin"], display: "swap" });
const display = Sora({ variable: "--font-display-face", subsets: ["latin"], weight: ["500", "600", "700"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "BizzingPath", template: "%s · BizzingPath" },
  description: "The unwritten rules of American work nobody tells you.",
  applicationName: "BizzingPath",
  appleWebApp: { capable: true, title: "BizzingPath", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4F6FA" },
    { media: "(prefers-color-scheme: dark)", color: "#060B16" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full bg-bg text-ink">
        {children}
        <UpdateBanner />
      </body>
    </html>
  );
}
