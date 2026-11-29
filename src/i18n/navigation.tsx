"use client";

import NextLink from "next/link";
import { usePathname as useNextPathname, useRouter as useNextRouter } from "next/navigation";
import { useMemo, type ComponentProps } from "react";
import { useI18n } from "./client";
import type { Locale } from "./config";
import { localizePath, stripLocale } from "./paths";

/**
 * Locale-aware stand-ins for Next's navigation APIs: app code uses plain paths ("/cart") and
 * these add the locale prefix. ESLint forbids the Next originals outside `src/i18n`.
 */

type Href = ComponentProps<typeof NextLink>["href"];

const localizeHref = (href: Href, locale: Locale): Href =>
  typeof href === "string" ? localizePath(href, locale) : { ...href, pathname: href.pathname && localizePath(href.pathname, locale) };

export function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  const { locale } = useI18n();
  return <NextLink href={localizeHref(href, locale)} {...props} />;
}

export function useRouter() {
  const router = useNextRouter();
  const { locale } = useI18n();
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) => router.push(localizePath(href, locale), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) => router.replace(localizePath(href, locale), options),
      prefetch: (href: string, options?: Parameters<typeof router.prefetch>[1]) => router.prefetch(localizePath(href, locale), options),
    }),
    [router, locale],
  );
}

/** The current app path, without its locale prefix: "/ar/admin/orders" → "/admin/orders". */
export const usePathname = () => stripLocale(useNextPathname());
