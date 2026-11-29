import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { lang } from "next/root-params";
import { DEFAULT_LOCALE, isLocale, LOCALE_HEADER, type Locale } from "./config";
import { MESSAGES } from "./messages";
import { localizePath } from "./paths";
import { createI18n, type I18n } from "./translator";

/**
 * Two ways to know the locale on the server:
 *  - `getLocale()` reads the `[lang]` root param: for Server Components and `use cache`
 *    functions (it is static per route and becomes part of cache keys).
 *  - `getRequestLocale()` reads the header the proxy sets: for Server Actions and anything
 *    else root params can't reach. Reading headers makes a render dynamic, so pages avoid it.
 */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getRequestLocale(): Promise<Locale> {
  const value = (await headers()).get(LOCALE_HEADER);
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

const instances = new Map<Locale, I18n>();
/** One translator per locale for the whole process: it holds no request state. */
export function i18nFor(locale: Locale): I18n {
  let i18n = instances.get(locale);
  if (!i18n) instances.set(locale, (i18n = createI18n(locale, MESSAGES[locale])));
  return i18n;
}

export const getI18n = async () => i18nFor(await getLocale());
export const getRequestI18n = async () => i18nFor(await getRequestLocale());

/**
 * `redirect()` to an app path, in the request's language. Pages that know their locale
 * (`await getLocale()`) pass it, which keeps them free of request headers.
 */
export async function localizedRedirect(path: string, locale?: Locale): Promise<never> {
  redirect(localizePath(path, locale ?? (await getRequestLocale())));
}

type PageTitle = keyof I18n["messages"]["meta"]["titles"];

/** `export const generateMetadata = pageTitle("cart")`: the page's title in the page's language. */
export const pageTitle =
  (key: PageTitle) =>
  async (): Promise<Metadata> => ({ title: (await getI18n()).messages.meta.titles[key] });
