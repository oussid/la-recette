"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cart } from "@/lib/cart-store";
import { priceProduct, type Selection } from "@/lib/pricing";
import type { MenuProduct } from "@/server/services/menu";
import { AddToCartBar } from "./add-to-cart-bar";
import { describeSelections, ModifierPicker } from "./modifier-picker";

export function ProductConfigurator({ product }: { product: MenuProduct }) {
  const router = useRouter();
  const [selections, setSelections] = useState<Selection[]>([]);
  const [quantity, setQuantity] = useState(1);
  const priced = priceProduct(product, selections);

  return (
    <>
      <ModifierPicker sections={product.sections} value={selections} onChange={setSelections} />
      <AddToCartBar
        quantity={quantity}
        setQuantity={setQuantity}
        unitPrice={priced.ok ? priced.value.unitPrice : null}
        error={priced.ok ? null : priced.error}
        onAdd={() => {
          cart.add({
            type: "product",
            productId: product.id,
            selections,
            quantity,
            name: product.name,
            summary: describeSelections(product.sections, selections),
          });
          router.push("/");
        }}
      />
    </>
  );
}
