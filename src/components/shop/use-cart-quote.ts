"use client";

import { useEffect, useMemo, useState } from "react";
import type { I18n } from "@/i18n/translator";
import { toPayload, useCart, type StoredLine } from "@/lib/cart-store";
import { describeLine } from "@/lib/selections";
import { quoteCartAction } from "@/server/actions/shop";
import type { CartQuote } from "@/server/services/cart-pricing";

type Quoted = { lines: StoredLine[]; quote: CartQuote | null; error: string | null };
type QuotedLine = CartQuote["lines"][number];

/**
 * What a cart line is called. The browser stored its name in the language it was added in;
 * the quote names it in the page's language, so once it's in, it wins (switching language relabels the cart).
 */
export function lineLabel(line: StoredLine, quoted: QuotedLine | undefined, i18n: I18n): { name: string; details: string[] } {
  return quoted?.ok ? { name: quoted.line.name, details: describeLine(quoted.line, i18n) } : { name: line.name, details: line.summary };
}

/**
 * Cart lines + their authoritative server-side quote, refreshed whenever the cart changes.
 * Until the new quote arrives the previous one stays up (`pending`), and line prices are
 * looked up by line key, so a removed or reordered line never shows another line's price.
 */
export function useCartQuote() {
  const lines = useCart();
  const [quoted, setQuoted] = useState<Quoted | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!lines.length) return;
    quoteCartAction({ lines: toPayload(lines) }).then((res) => {
      if (!cancelled) setQuoted({ lines, quote: res.ok ? res.data : null, error: res.ok ? null : res.error });
    });
    return () => {
      cancelled = true;
    };
  }, [lines]);

  const byKey = useMemo(
    () => new Map(quoted?.quote?.lines.map((q, i) => [quoted.lines[i].key, q]) ?? []),
    [quoted],
  );

  const empty = !lines.length;
  return {
    lines,
    quote: empty ? null : (quoted?.quote ?? null),
    lineQuote: (key: string) => byKey.get(key),
    pending: !empty && quoted?.lines !== lines,
    error: empty ? null : (quoted?.error ?? null),
  };
}
