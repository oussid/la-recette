import type { Metadata, Viewport } from "next";
import { Figtree, Noto_Sans_Arabic } from "next/font/google";
import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { Toaster } from "@/components/ui/sonner";
import { I18nProvider } from "@/i18n/client";
import { isLocale, LOCALE_META, LOCALES } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";
import { getI18n } from "@/i18n/server";
import { RESTAURANT } from "@/lib/restaurant";
import { cn } from "@/lib/utils";
import "../globals.css";

const sans = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });
// Arabic glyphs only: the font stack falls through to it for Arabic text, in any locale.
const arabic = Noto_Sans_Arabic({ subsets: ["arabic"], variable: "--font-arabic", display: "swap" });

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { messages } = await getI18n();
  return {
    title: { default: RESTAURANT.name, template: `%s · ${RESTAURANT.name}` },
    description: messages.meta.tagline,
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

/** Page chrome lives in the pages: the menu and items have their own headers, other customer pages use PageShell. */
export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await lang();
  if (!isLocale(locale)) notFound();
  const { dir } = LOCALE_META[locale];

  return (
    <html lang={locale} dir={dir} className={cn(sans.variable, arabic.variable)}>
      <body>
        <I18nProvider locale={locale} messages={MESSAGES[locale]}>
          {children}
          {/* Top-centre: the bottom of the screen belongs to the cart and action bars. */}
          <Toaster position="top-center" dir={dir} />
        </I18nProvider>
      </body>
    </html>
  );
}
