"use client";

import type { MouseEvent } from "react";
import { IconButton } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { LOCALE_META, LOCALES } from "@/i18n/config";
import { usePathname } from "@/i18n/navigation";

/**
 * A button per other language, to the same page in it. The link always names its locale
 * ("/fr/cart", "/ar/cart"): the proxy remembers the choice in a cookie and serves French at its
 * unprefixed URL. A full page load, since the whole document changes language and direction.
 */
export function LanguageSwitcher() {
  const { locale } = useI18n();
  const path = usePathname();
  // Query and hash only exist in the browser: added when followed.
  const keepQuery = (e: MouseEvent<HTMLAnchorElement>) => {
    e.currentTarget.href += window.location.search + window.location.hash;
  };

  return LOCALES.filter((l) => l !== locale).map((l) => (
    <IconButton key={l} label={LOCALE_META[l].label} asChild>
      <a href={`/${l}${path === "/" ? "" : path}`} hrefLang={l} lang={l} onClick={keepQuery} className="text-sm font-bold">
        {LOCALE_META[l].short}
      </a>
    </IconButton>
  ));
}
