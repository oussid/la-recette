"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cart } from "@/lib/cart-store";
import { menuItemHref } from "@/lib/menu";
import { priceProduct, type Selection } from "@/lib/pricing";
import { describeSelections } from "@/lib/selections";
import type { MenuProduct } from "@/server/services/menu";
import { ConfiguratorForm } from "./configurator-form";
import { modifierBlocker, ModifierSections } from "./modifier-sections";

export function ProductConfigurator({ product }: { product: MenuProduct }) {
  const router = useRouter();
  const [selections, setSelections] = useState<Selection[]>([]);
  const preview = priceProduct(product, selections, { requireComplete: false });

  return (
    <ConfiguratorForm
      unitPrice={preview.ok ? preview.value.unitPrice : 0}
      unavailable={preview.ok ? undefined : preview.error}
      blocker={modifierBlocker(product.id, product.sections, selections)}
      onAdd={(quantity) => {
        cart.add({
          type: "product",
          productId: product.id,
          selections,
          quantity,
          name: product.name,
          imagePublicId: product.imagePublicId,
          summary: describeSelections(product.sections, selections),
        });
        router.push(menuItemHref("product", product.id));
      }}
    >
      <ModifierSections scope={product.id} sections={product.sections} value={selections} onChange={setSelections} />
    </ConfiguratorForm>
  );
}
