"use client";

import { Direction } from "radix-ui";
import { createContext, use, useMemo, type ReactNode } from "react";
import type { Locale } from "./config";
import type { Messages } from "./messages/types";
import { createI18n, type I18n } from "./translator";

const I18nContext = createContext<I18n | null>(null);

/**
 * Gives Client Components the page's language (`useI18n()`), and radix primitives its
 * direction, so menus, selects and switches flip in RTL. Rendered once, by the root layout,
 * with the one dictionary the page needs.
 */
export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: ReactNode }) {
  const i18n = useMemo(() => createI18n(locale, messages), [locale, messages]);
  return (
    <I18nContext value={i18n}>
      <Direction.Provider dir={i18n.dir}>{children}</Direction.Provider>
    </I18nContext>
  );
}

export function useI18n(): I18n {
  const i18n = use(I18nContext);
  if (!i18n) throw new Error("useI18n() must be used inside <I18nProvider>");
  return i18n;
}
