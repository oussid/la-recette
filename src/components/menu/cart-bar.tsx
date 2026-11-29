"use client";

import { BottomBar } from "@/components/page-parts";
import { useCartQuote } from "@/components/shop/use-cart-quote";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { Link } from "@/i18n/navigation";
import { cartCount } from "@/lib/cart-store";

/** Floating "Voir le panier" bar, shown once the cart has something in it. Total is the server quote. */
export function CartBar() {
  const { t, money, messages } = useI18n();
  const { lines, quote } = useCartQuote();
  const count = cartCount(lines);
  if (!count) return null;

  const total = quote ? money(quote.subtotal) : null;
  return (
    <BottomBar>
      <Button asChild size="lg" className="gap-3 ps-2">
        <Link href="/cart" aria-label={[t("nav.viewCart"), t("common.items", { count }), total].filter(Boolean).join(messages.common.listSeparator)}>
          <span className="grid size-10 place-items-center rounded-full bg-ink text-sm tabular-nums text-white">{count}</span>
          <span className="flex-1 text-start">{t("nav.viewCart")}</span>
          {total && <span className="tabular-nums">{total}</span>}
        </Link>
      </Button>
    </BottomBar>
  );
}
