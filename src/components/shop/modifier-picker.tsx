"use client";

import type { PricingSection, Selection } from "@/lib/pricing";
import { formatMAD } from "@/lib/money";

/** Renders a product's modifier sections; shared by the product and deal configurators. */
export function ModifierPicker({
  sections,
  value,
  onChange,
}: {
  sections: PricingSection[];
  value: Selection[];
  onChange: (next: Selection[]) => void;
}) {
  const qty = (sectionId: string, optionId: string) =>
    value.find((s) => s.sectionId === sectionId && s.optionId === optionId)?.quantity ?? 0;

  function set(section: PricingSection, optionId: string, quantity: number) {
    const single = section.maxSelect === 1;
    const rest = value.filter((s) => s.sectionId !== section.id || (!single && s.optionId !== optionId));
    onChange(quantity > 0 ? [...rest, { sectionId: section.id, optionId, quantity }] : rest);
  }

  return (
    <div className="space-y-4">
      {sections.map((section) => {
        const count = value.filter((s) => s.sectionId === section.id).reduce((n, s) => n + s.quantity, 0);
        const full = count >= section.maxSelect;
        const radio = section.maxSelect === 1 && section.maxPerOption === 1;
        return (
          <fieldset key={section.id} className="space-y-2">
            <legend className="font-semibold">
              {section.label}{" "}
              <span className="text-xs font-normal text-neutral-500">
                {section.minSelect > 0 ? `obligatoire · ` : ""}
                {section.maxSelect > 1 ? `jusqu'à ${section.maxSelect}` : "1 au choix"}
                {section.freeQuantity > 0 ? ` · ${section.freeQuantity} inclus` : ""}
              </span>
            </legend>
            {section.options.map((o) => {
              const q = qty(section.id, o.id);
              const price = section.freeQuantity >= section.maxSelect || o.price === 0 ? "" : `+${formatMAD(o.price)}`;
              return (
                <div key={o.id} className={`flex items-center gap-2 ${o.isAvailable ? "" : "opacity-40"}`}>
                  <input
                    id={`${section.id}-${o.id}`}
                    type={radio ? "radio" : "checkbox"}
                    name={section.id}
                    checked={q > 0}
                    disabled={!o.isAvailable || (!radio && q === 0 && full)}
                    onChange={(e) => set(section, o.id, e.target.checked ? 1 : 0)}
                  />
                  <label htmlFor={`${section.id}-${o.id}`} className="flex-1 font-normal">
                    {o.name}
                  </label>
                  {section.maxPerOption > 1 && q > 0 && (
                    <span className="flex items-center gap-1">
                      <button type="button" className="px-2" onClick={() => set(section, o.id, q - 1)}>−</button>
                      {q}
                      <button type="button" className="px-2" disabled={full || q >= section.maxPerOption} onClick={() => set(section, o.id, q + 1)}>+</button>
                    </span>
                  )}
                  <span className="text-sm text-neutral-500">{price}</span>
                </div>
              );
            })}
          </fieldset>
        );
      })}
    </div>
  );
}

/** Human-readable summary of selections for the cart. */
export function describeSelections(sections: PricingSection[], selections: Selection[]): string[] {
  return selections.flatMap((s) => {
    const option = sections.find((x) => x.id === s.sectionId)?.options.find((o) => o.id === s.optionId);
    return option ? [`${s.quantity > 1 ? `${s.quantity}× ` : ""}${option.name}`] : [];
  });
}
