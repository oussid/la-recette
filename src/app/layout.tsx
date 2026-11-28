import type { Metadata, Viewport } from "next";
import { Figtree } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { RESTAURANT } from "@/lib/restaurant";
import "./globals.css";

const sans = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = {
  title: { default: RESTAURANT.name, template: `%s · ${RESTAURANT.name}` },
  description: RESTAURANT.tagline,
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

/** Page chrome lives in the pages: the menu and items have their own headers, other customer pages use PageShell. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={sans.variable}>
      <body>
        {children}
        {/* Top-centre: the bottom of the screen belongs to the cart and action bars. */}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
