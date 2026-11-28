"use client";

import Link from "next/link";
import { BagIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/button";
import { cartCount, useCart } from "@/lib/cart-store";
import { plural } from "@/lib/text";

export function CartButton() {
  const count = cartCount(useCart());
  return (
    <IconButton label={count ? `Panier, ${plural(count, "article")}` : "Panier"} asChild>
      <Link href="/cart">
        <BagIcon />
        {count > 0 && (
          <span
            aria-hidden
            className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-bold tabular-nums text-primary-foreground ring-2 ring-background"
          >
            {count}
          </span>
        )}
      </Link>
    </IconButton>
  );
}
