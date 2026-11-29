import { DEFAULT_LOCALE, isLocale, LOCALES, type Locale } from "./config";
import { localizePath, splitLocale } from "./paths";

/**
 * Where a page request goes, decided from its URL, the saved choice and the browser's languages.
 * Pure, so the proxy stays a thin adapter and the rules are unit-tested.
 *
 *  - `/fr/…` (the switcher's link to French) remembers French and redirects to the canonical, unprefixed URL.
 *  - `/ar/…` is served as is, and remembered.
 *  - Unprefixed URLs are French, unless the visitor chose (cookie) or prefers (Accept-Language,
 *    first visit only) another locale: then a GET is redirected to it.
 */
export type LocaleRoute =
  | { action: "redirect"; to: string; remember?: Locale }
  | { action: "serve"; locale: Locale; /** Internal path to render, when it differs from the URL. */ rewrite?: string; remember?: Locale };

export function routeLocale(req: { pathname: string; method: string; cookie?: string; acceptLanguage?: string | null }): LocaleRoute {
  const { locale, path } = splitLocale(req.pathname);
  const saved = isLocale(req.cookie) ? req.cookie : undefined;
  const remember = (l: Locale) => (saved === l ? undefined : l);

  if (locale === DEFAULT_LOCALE) return { action: "redirect", to: path, remember: remember(locale) };
  if (locale) return { action: "serve", locale, remember: remember(locale) };

  const preferred = saved ?? negotiate(req.acceptLanguage);
  const navigable = req.method === "GET" || req.method === "HEAD";
  if (preferred !== DEFAULT_LOCALE && navigable) return { action: "redirect", to: localizePath(path, preferred) };
  return { action: "serve", locale: DEFAULT_LOCALE, rewrite: `/${DEFAULT_LOCALE}${path === "/" ? "" : path}` };
}

/** The supported locale the browser ranks highest ("ar-MA,ar;q=0.9,fr;q=0.8" → "ar"); the default otherwise. */
export function negotiate(header: string | null | undefined): Locale {
  const ranked = (header ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = Number(params.find((p) => p.trim().startsWith("q="))?.split("=")[1] ?? 1);
      return { lang: tag.split("-")[0].toLowerCase(), q: Number.isNaN(q) ? 0 : q };
    })
    .filter((l) => l.q > 0)
    .sort((a, b) => b.q - a.q);
  return ranked.map((l) => l.lang).find((l): l is Locale => LOCALES.includes(l as Locale)) ?? DEFAULT_LOCALE;
}
