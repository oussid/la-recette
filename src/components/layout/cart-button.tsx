"use client";

import { BagIcon } from "@/components/icons";
import { IconLink } from "@/components/ui";
import { cartCount, useCart } from "@/lib/cart-store";
import { plural } from "@/lib/text";

export function CartButton() {
  const count = cartCount(useCart());
  return (
    <IconLink href="/cart" label={count ? `Panier, ${plural(count, "article")}` : "Panier"}>
      <BagIcon />
      {count > 0 && (
        <span
          aria-hidden
          className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold tabular-nums text-ink ring-2 ring-white"
        >
          {count}
        </span>
      )}
    </IconLink>
  );
}
