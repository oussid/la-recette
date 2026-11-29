/**
 * The languages the app speaks. Pure: shared by the proxy, the server and the browser.
 * Adding a language = adding it here and writing its dictionary in `messages/`.
 */
export const LOCALES = ["fr", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

/** Served without a URL prefix (`/cart`); every other locale is prefixed (`/ar/cart`). */
export const DEFAULT_LOCALE: Locale = "fr";

/** The language of the plain DB columns (`name`, `description`…); other locales live in `translations`. */
export const SOURCE_LOCALE = "fr" satisfies Locale;
export type ContentLocale = Exclude<Locale, typeof SOURCE_LOCALE>;
export const CONTENT_LOCALES = LOCALES.filter((l): l is ContentLocale => l !== SOURCE_LOCALE);

export type Direction = "ltr" | "rtl";

type LocaleMeta = {
  dir: Direction;
  /** BCP 47 tag for Intl. */
  intl: string;
  /** Own name, said by the switcher. */
  label: string;
  /** Own short name, shown on the switcher button. */
  short: string;
};

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  fr: { dir: "ltr", intl: "fr-MA", label: "Français", short: "FR" },
  ar: { dir: "rtl", intl: "ar-MA", label: "العربية", short: "ع" },
};

export const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

/** Remembers the visitor's choice; the proxy reads it on unprefixed URLs. */
export const LOCALE_COOKIE = "locale";
/** Set by the proxy on every page request, for code without root params (Server Actions). */
export const LOCALE_HEADER = "x-locale";
