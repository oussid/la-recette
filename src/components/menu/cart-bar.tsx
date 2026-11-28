"use client";

import Link from "next/link";
import { useCartQuote } from "@/components/shop/use-cart-quote";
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
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-linear-to-t from-white via-white/80 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6">
      <Link
        href="/cart"
        aria-label={["Voir le panier", plural(count, "article"), total].filter(Boolean).join(", ")}
        className="pointer-events-auto mx-auto flex h-14 max-w-2xl items-center gap-3 rounded-full bg-brand pl-2 pr-6 font-semibold text-ink shadow-lg shadow-black/10 transition hover:bg-brand-strong active:scale-[0.99]"
      >
        <span className="grid size-10 place-items-center rounded-full bg-ink text-sm tabular-nums text-white">{count}</span>
        <span className="flex-1">Voir le panier</span>
        {total && <span className="tabular-nums">{total}</span>}
      </Link>
    </div>
  );
}
