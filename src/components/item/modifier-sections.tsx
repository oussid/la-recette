"use client";

import { Stepper } from "@/components/stepper";
import { useI18n } from "@/i18n/client";
import type { I18n } from "@/i18n/translator";
import type { PricingSection, Selection } from "@/lib/pricing";
import {
  firstUnmetSection,
  isSectionFull,
  isSectionMet,
  optionControl,
  optionPriceLabel,
  optionQuantity,
  sectionCount,
  sectionHint,
  setOptionQuantity,
} from "@/lib/selections";
import type { Blocker } from "./configurator-form";
import { ChoiceInput, OptionRow, OptionSection } from "./option-section";

/** DOM id of a section. `scope` keeps ids unique when one product appears in two deal slots. */
const sectionDomId = (scope: string, sectionId: string) => `opt-${scope}-${sectionId}`;

/** The first required section still incomplete, as something the form can point to. */
export function modifierBlocker(scope: string, sections: PricingSection[], selections: Selection[], { t }: I18n): Blocker | null {
  const unmet = firstUnmetSection(sections, selections);
  return unmet ? { targetId: sectionDomId(scope, unmet.id), message: t("item.complete", { name: unmet.label }) } : null;
}

/** A product's modifier sections; shared by the product and deal configurators. */
export function ModifierSections({
  scope,
  sections,
  value,
  onChange,
}: {
  scope: string;
  sections: PricingSection[];
  value: Selection[];
  onChange: (next: Selection[]) => void;
}) {
  const i18n = useI18n();
  return sections.map((section) => {
    const control = optionControl(section);
    const full = isSectionFull(section, value);
    const room = section.maxSelect - sectionCount(value, section.id);

    return (
      <OptionSection
        key={section.id}
        id={sectionDomId(scope, section.id)}
        title={section.label}
        hint={sectionHint(section, i18n)}
        required={section.minSelect > 0}
        met={isSectionMet(section, value)}
      >
        {section.options.map((option) => {
          const quantity = optionQuantity(value, section.id, option.id);
          const set = (n: number) => onChange(setOptionQuantity(value, section, option.id, n));
          const disabled = !option.isAvailable || (control !== "radio" && quantity === 0 && full);
          const rowProps = { name: option.name, price: optionPriceLabel(section, option, i18n), disabled };

          return control === "stepper" ? (
            <OptionRow key={option.id} {...rowProps}>
              <Stepper
                value={quantity}
                max={option.isAvailable ? Math.min(section.maxPerOption, quantity + room) : quantity}
                onChange={set}
                label={option.name}
              />
            </OptionRow>
          ) : (
            <OptionRow key={option.id} {...rowProps} tappable>
              <ChoiceInput
                type={control}
                name={sectionDomId(scope, section.id)}
                checked={quantity > 0}
                disabled={disabled}
                onSelect={() => set(1)}
                onDeselect={control === "checkbox" || section.minSelect === 0 ? () => set(0) : undefined}
              />
            </OptionRow>
          );
        })}
      </OptionSection>
    );
  });
}
