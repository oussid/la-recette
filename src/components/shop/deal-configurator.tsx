"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cart } from "@/lib/cart-store";
import { formatMAD } from "@/lib/money";
import { priceDeal, type DealChoice } from "@/lib/pricing";
import type { MenuDeal } from "@/server/services/menu";
import { AddToCartBar } from "./add-to-cart-bar";
import { describeSelections, ModifierPicker } from "./modifier-picker";

export function DealConfigurator({ deal }: { deal: MenuDeal }) {
  const router = useRouter();
  const products = new Map(deal.products.map((p) => [p.id, p]));
  const [choices, setChoices] = useState<Record<string, DealChoice>>({});
  const [quantity, setQuantity] = useState(1);
  const list = deal.slots.flatMap((s) => (choices[s.id] ? [choices[s.id]] : []));
  const priced = priceDeal(deal, list, products);

  const setChoice = (slotId: string, choice: Omit<DealChoice, "slotId">) =>
    setChoices((c) => ({ ...c, [slotId]: { slotId, ...choice } }));

  return (
    <>
      <div className="space-y-6">
        {deal.slots.map((slot) => {
          const chosen = choices[slot.id];
          const product = chosen && products.get(chosen.productId);
          return (
            <section key={slot.id} className="space-y-2">
              <h2>{slot.name}</h2>
              {slot.products.map((sp) => {
                const p = products.get(sp.productId)!;
                return (
                  <label key={sp.productId} className={`flex items-center gap-2 font-normal ${p.isAvailable ? "" : "opacity-40"}`}>
                    <input
                      type="radio"
                      name={slot.id}
                      disabled={!p.isAvailable}
                      checked={chosen?.productId === p.id}
                      onChange={() => setChoice(slot.id, { productId: p.id, selections: [] })}
                    />
                    <span className="flex-1">{p.name}</span>
                    {sp.extraPrice > 0 && <span className="text-sm text-neutral-500">+{formatMAD(sp.extraPrice)}</span>}
                  </label>
                );
              })}
              {product && product.sections.length > 0 && (
                <div className="ml-4 border-l pl-3">
                  <ModifierPicker
                    sections={product.sections}
                    value={chosen.selections}
                    onChange={(selections) => setChoice(slot.id, { productId: product.id, selections })}
                  />
                </div>
              )}
            </section>
          );
        })}
      </div>
      <AddToCartBar
        quantity={quantity}
        setQuantity={setQuantity}
        unitPrice={priced.ok ? priced.value.unitPrice : null}
        error={priced.ok ? null : priced.error}
        onAdd={() => {
          cart.add({
            type: "deal",
            dealId: deal.id,
            choices: list,
            quantity,
            name: deal.name,
            summary: list.map((c) => {
              const p = products.get(c.productId)!;
              const extras = describeSelections(p.sections, c.selections);
              return extras.length ? `${p.name} (${extras.join(", ")})` : p.name;
            }),
          });
          router.push("/");
        }}
      />
    </>
  );
}
