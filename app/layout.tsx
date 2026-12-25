import type { Metadata, Viewport } from "next";
import PwaRegister from "@/components/PwaRegister";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Cremeria Vienna · Προμήθειες",
  description: "Διαχείριση προμηθευτών και υλικών",
  appleWebApp: { capable: true, title: "Vienna Προμήθειες", statusBarStyle: "default" },
  other: { "apple-mobile-web-app-capable": "yes" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#102F68" };

const sans = IBM_Plex_Sans({ subsets: ["greek", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-mono", display: "swap" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="el" className={`${sans.variable} ${mono.variable}`}>
      <body>{children}<PwaRegister /></body>
    </html>
  );
}
