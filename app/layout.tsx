import type { Metadata, Viewport } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import "./globals.css";

// next/font self-hosts the files at build time: no request to a font CDN at run time.
const sans = Inter({ variable: "--font-sans-face", subsets: ["latin"], display: "swap" });
const serif = Source_Serif_4({ variable: "--font-serif-face", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "BizzingPath", template: "%s · BizzingPath" },
  description: "The unwritten rules of American work nobody tells you.",
  applicationName: "BizzingPath",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "BizzingPath", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F4EE" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1320" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} h-full antialiased`}>
      <body className="min-h-full bg-bg text-ink">{children}</body>
    </html>
  );
}
