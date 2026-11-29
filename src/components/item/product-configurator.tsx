"use client";

import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { useRouter } from "@/i18n/navigation";
import { cart } from "@/lib/cart-store";
import { menuItemHref } from "@/lib/menu";
import { priceProduct, type Selection } from "@/lib/pricing";
import { describeSelections } from "@/lib/selections";
import type { LocalizedProduct } from "@/server/services/menu";
import { ConfiguratorForm } from "./configurator-form";
import { modifierBlocker, ModifierSections } from "./modifier-sections";

export function ProductConfigurator({ product }: { product: LocalizedProduct }) {
  const router = useRouter();
  const i18n = useI18n();
  const [selections, setSelections] = useState<Selection[]>([]);
  const preview = priceProduct(product, selections, i18n, { requireComplete: false });

  return (
    <ConfiguratorForm
      unitPrice={preview.ok ? preview.value.unitPrice : 0}
      unavailable={preview.ok ? undefined : preview.error}
      blocker={modifierBlocker(product.id, product.sections, selections, i18n)}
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
