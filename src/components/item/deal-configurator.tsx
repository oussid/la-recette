"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DiscountedPrice } from "@/components/discounted-price";
import { cart } from "@/lib/cart-store";
import { menuItemHref } from "@/lib/menu";
import { dealPriceRange, dealSlotPrices, discountedPrice, priceDeal, type DealChoice, type PricePair } from "@/lib/pricing";
import { describeSelections } from "@/lib/selections";
import type { MenuDeal } from "@/server/services/menu";
import { ConfiguratorForm, type Blocker } from "./configurator-form";
import { modifierBlocker, ModifierSections } from "./modifier-sections";
import { ChoiceInput, OptionRow, OptionSection } from "./option-section";

type Choices = Record<string, DealChoice>;

const slotDomId = (slotId: string) => `slot-${slotId}`;

/** Slots offering a single product start with it chosen: there's nothing to decide. */
function initialChoices(deal: MenuDeal, products: Map<string, MenuDeal["products"][number]>): Choices {
  return Object.fromEntries(
    deal.slots.flatMap((slot) => {
      const [only, ...others] = slot.products;
      return only && !others.length && products.get(only.productId)?.isAvailable
        ? [[slot.id, { slotId: slot.id, productId: only.productId, selections: [] }]]
        : [];
    }),
  );
}

/** The least the slots still to choose will add: the price shown starts at the deal's "from" price, not 0. */
function pendingFloor(deal: MenuDeal, products: Map<string, MenuDeal["products"][number]>, choices: Choices): PricePair {
  const pending = deal.slots.filter((s) => !choices[s.id]);
  const range = pending.length ? dealPriceRange(deal.discountPercent, dealSlotPrices({ ...deal, slots: pending }, products)) : null;
  return range?.min ?? { original: 0, price: 0 };
}

export function DealConfigurator({ deal }: { deal: MenuDeal }) {
  const router = useRouter();
  const products = new Map(deal.products.map((p) => [p.id, p]));
  const [choices, setChoices] = useState(() => initialChoices(deal, products));
  const list = deal.slots.flatMap((s) => (choices[s.id] ? [choices[s.id]] : []));
  const preview = priceDeal(deal, list, products, { requireComplete: false });
  const floor = pendingFloor(deal, products, choices);

  const setChoice = (slotId: string, choice: Omit<DealChoice, "slotId">) =>
    setChoices((c) => ({ ...c, [slotId]: { slotId, ...choice } }));

  /** First empty slot, else the first chosen product still missing a required option. */
  function blocker(): Blocker | null {
    for (const slot of deal.slots) {
      const chosen = choices[slot.id];
      if (!chosen) return { targetId: slotDomId(slot.id), message: `Choisissez « ${slot.name} »` };
      const missing = modifierBlocker(slot.id, products.get(chosen.productId)!.sections, chosen.selections);
      if (missing) return missing;
    }
    return null;
  }

  return (
    <ConfiguratorForm
      unitPrice={preview.ok ? preview.value.unitPrice + floor.price : 0}
      originalUnitPrice={preview.ok ? preview.value.originalUnitPrice + floor.original : 0}
      unavailable={preview.ok ? undefined : preview.error}
      blocker={blocker()}
      onAdd={(quantity) => {
        cart.add({
          type: "deal",
          dealId: deal.id,
          choices: list,
          quantity,
          name: deal.name,
          imagePublicId: deal.imagePublicId,
          summary: list.map((c) => {
            const p = products.get(c.productId)!;
            const extras = describeSelections(p.sections, c.selections);
            return extras.length ? `${p.name} (${extras.join(", ")})` : p.name;
          }),
        });
        router.push(menuItemHref("deal", deal.id));
      }}
    >
      {deal.slots.map((slot) => {
        const chosen = choices[slot.id];
        const product = chosen && products.get(chosen.productId);
        return (
          <div key={slot.id}>
            <OptionSection id={slotDomId(slot.id)} title={slot.name} hint="1 au choix" required met={!!chosen}>
              {slot.products.map(({ productId }) => {
                const p = products.get(productId)!;
                return (
                  <OptionRow
                    key={p.id}
                    name={p.name}
                    price={<DiscountedPrice price={discountedPrice(p.basePrice, deal.discountPercent)} original={p.basePrice} className="font-medium text-foreground" />}
                    disabled={!p.isAvailable}
                    tappable
                  >
                    <ChoiceInput
                      type="radio"
                      name={slotDomId(slot.id)}
                      checked={chosen?.productId === p.id}
                      disabled={!p.isAvailable}
                      onSelect={() => setChoice(slot.id, { productId: p.id, selections: [] })}
                    />
                  </OptionRow>
                );
              })}
            </OptionSection>

            {product && product.sections.length > 0 && (
              <div className="ml-1 border-l-2 border-border pl-4">
                <ModifierSections
                  scope={slot.id}
                  sections={product.sections}
                  value={chosen.selections}
                  onChange={(selections) => setChoice(slot.id, { productId: product.id, selections })}
                />
              </div>
            )}
          </div>
        );
      })}
    </ConfiguratorForm>
  );
}
