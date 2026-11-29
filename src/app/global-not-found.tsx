import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import { MESSAGES } from "@/i18n/messages";
import { RESTAURANT } from "@/lib/restaurant";
import "./globals.css";

const sans = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = { title: `${MESSAGES.fr.meta.titles.notFound} · ${RESTAURANT.name}` };

/**
 * For URLs outside every locale (the proxy routes pages into one, so this is rare: a stray
 * file path). There is no locale to speak, so it says it in both.
 */
export default function GlobalNotFound() {
  return (
    <html lang="fr" className={sans.variable}>
      <body className="grid min-h-dvh place-items-center p-6 text-center">
        <main className="space-y-6">
          {(["fr", "ar"] as const).map((locale) => (
            <section key={locale} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
              <h1>{MESSAGES[locale].meta.titles.notFound}</h1>
              <p className="mt-1 text-muted-foreground">{MESSAGES[locale].meta.notFound.text}</p>
              <a href={locale === "ar" ? "/ar" : "/"} className="mt-3 inline-block font-semibold underline underline-offset-2">
                {MESSAGES[locale].nav.backToMenu}
              </a>
            </section>
          ))}
        </main>
      </body>
    </html>
  );
}
