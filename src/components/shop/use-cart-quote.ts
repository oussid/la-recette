"use client";

import { useEffect, useState } from "react";
import { toPayload, useCart } from "@/lib/cart-store";
import { quoteCartAction } from "@/server/actions/shop";
import type { CartQuote } from "@/server/services/cart-pricing";

/** Cart lines + their authoritative server-side quote, refreshed whenever the cart changes. */
export function useCartQuote() {
  const lines = useCart();
  const [quote, setQuote] = useState<CartQuote | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!lines.length) return;
    quoteCartAction({ lines: toPayload(lines) }).then((res) => {
      if (cancelled) return;
      setQuote(res.ok ? res.data : null);
      setError(res.ok ? null : res.error);
    });
    return () => {
      cancelled = true;
    };
  }, [lines]);

  return { lines, quote: lines.length ? quote : null, error };
}
