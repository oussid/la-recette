import { DEFAULT_LOCALE, isLocale, type Locale } from "./config";

/**
 * `path` as served in `locale`: the default locale is unprefixed ("/cart"), the others are
 * prefixed ("/ar/cart"). Only app-relative paths are touched; "//host", "https://…" and "#x" pass through.
 */
export function localizePath(href: string, locale: Locale): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const path = splitLocale(href).path; // an already-prefixed path is re-prefixed, never doubled
  if (locale === DEFAULT_LOCALE) return path;
  // "/" and "/?q" have no segment to put the prefix before: "/ar", "/ar?q".
  if (path === "/" || path.startsWith("/?") || path.startsWith("/#")) return `/${locale}${path.slice(1)}`;
  return `/${locale}${path}`;
}

/** Splits a URL path into its locale prefix (null when there is none) and the app path; query and hash are kept. */
export function splitLocale(href: string): { locale: Locale | null; path: string } {
  const segment = /^\/([^/?#]*)/.exec(href)?.[1];
  if (!isLocale(segment)) return { locale: null, path: href };
  const rest = href.slice(segment.length + 1);
  return { locale: segment, path: rest.startsWith("/") ? rest : `/${rest}` };
}

/** The app path without its locale prefix: "/ar/cart" → "/cart". */
export const stripLocale = (pathname: string) => splitLocale(pathname).path;
