import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { RESTAURANT } from "@/lib/restaurant";
import "./globals.css";

const sans = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = { title: RESTAURANT.name, description: RESTAURANT.tagline };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

/** Page chrome lives in the route groups: the menu has its own store header, other pages use AppShell. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}
