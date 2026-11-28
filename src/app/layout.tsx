import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountLinks } from "@/components/account-links";
import { CartBadge } from "@/components/shop/cart-badge";
import "./globals.css";

export const metadata: Metadata = { title: "La Recette", description: "Commandez en ligne" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f97316" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <body>
        <header className="sticky top-0 z-10 flex items-center gap-3 bg-white px-4 py-3 shadow-sm">
          <Link href="/" className="mr-auto text-lg font-bold text-orange-500">
            La Recette
          </Link>
          <Suspense fallback={null}>
            <AccountLinks />
          </Suspense>
          <CartBadge />
        </header>
        <main className="mx-auto w-full max-w-2xl p-4">{children}</main>
      </body>
    </html>
  );
}
