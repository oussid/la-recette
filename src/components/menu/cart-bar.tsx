"use client";

import Link from "next/link";
import { BottomBar } from "@/components/page-parts";
import { useCartQuote } from "@/components/shop/use-cart-quote";
import { Button } from "@/components/ui/button";
import { cartCount } from "@/lib/cart-store";
import { formatMAD } from "@/lib/money";
import { plural } from "@/lib/text";

/** Floating "Voir le panier" bar, shown once the cart has something in it. Total is the server quote. */
export function CartBar() {
  const { lines, quote } = useCartQuote();
  const count = cartCount(lines);
  if (!count) return null;

  const total = quote ? formatMAD(quote.subtotal) : null;
  return (
    <BottomBar>
      <Button asChild size="lg" className="gap-3 pl-2">
        <Link href="/cart" aria-label={["Voir le panier", plural(count, "article"), total].filter(Boolean).join(", ")}>
          <span className="grid size-10 place-items-center rounded-full bg-ink text-sm tabular-nums text-white">{count}</span>
          <span className="flex-1 text-left">Voir le panier</span>
          {total && <span className="tabular-nums">{total}</span>}
        </Link>
      </Button>
    </BottomBar>
  );
}
