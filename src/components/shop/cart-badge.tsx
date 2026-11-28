"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart-store";

export function CartBadge() {
  const count = useCart().reduce((n, l) => n + l.quantity, 0);
  return (
    <Link href="/cart" className="rounded-full bg-orange-500 px-3 py-1 text-sm font-semibold text-white">
      Panier{count > 0 && ` · ${count}`}
    </Link>
  );
}
