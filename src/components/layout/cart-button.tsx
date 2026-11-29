"use client";

import { BagIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { Link } from "@/i18n/navigation";
import { cartCount, useCart } from "@/lib/cart-store";

export function CartButton() {
  const { t } = useI18n();
  const count = cartCount(useCart());
  return (
    <IconButton label={count ? t("nav.cartWithItems", { items: t("common.items", { count }) }) : t("nav.cart")} asChild>
      <Link href="/cart">
        <BagIcon />
        {count > 0 && (
          <span
            aria-hidden
            className="absolute end-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-bold tabular-nums text-primary-foreground ring-2 ring-background"
          >
            {count}
          </span>
        )}
      </Link>
    </IconButton>
  );
}
