"use client";

import { useId, useState } from "react";
import { DiscountedPrice } from "@/components/discounted-price";
import { FormField } from "@/components/form-field";
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@/components/ui/input-group";
import { useI18n } from "@/i18n/client";
import { DEAL_DISCOUNT_MAX, DEAL_DISCOUNT_MIN, DEAL_DISCOUNT_PRESETS, type DealPriceRange } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { useFieldError } from "./form";

const parsePercent = (text: string) => (/^\d{1,2}$/.test(text.trim()) ? Number(text.trim()) : NaN);

/**
 * The deal's reduction: one click on a common percentage, or any whole value typed in.
 * Chips are real radios, so the keyboard and screen readers work as usual.
 */
export function DiscountPicker({ name = "discountPercent", value, onChange }: { name?: string; value: number; onChange: (percent: number) => void }) {
  const { t, discount } = useI18n();
  const group = useId();
  const inputId = useId();
  const { error, clear } = useFieldError(name);
  const [text, setText] = useState(String(value));
  const typed = parsePercent(text);
  const invalid = Number.isNaN(typed) || typed < DEAL_DISCOUNT_MIN || typed > DEAL_DISCOUNT_MAX;
  const message = invalid ? t("admin.deals.discountRange", { min: DEAL_DISCOUNT_MIN, max: DEAL_DISCOUNT_MAX }) : error;

  const pick = (percent: number) => {
    clear();
    setText(String(percent));
    onChange(percent);
  };

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t("admin.deals.quickDiscount")}</legend>
        <div className="flex flex-wrap gap-2">
          {DEAL_DISCOUNT_PRESETS.map((p) => (
            <label
              key={p}
              className={cn(
                "inline-flex h-10 min-w-16 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-bold tabular-nums transition",
                "bg-muted text-foreground hover:bg-brand-soft active:scale-95",
                "has-checked:bg-brand has-checked:text-ink has-checked:shadow-sm",
                "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
              )}
            >
              <input type="radio" name={group} checked={value === p} onChange={() => pick(p)} className="sr-only" />
              {discount(p)}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="max-w-44">
        <FormField label={t("admin.deals.exactDiscount")} htmlFor={inputId} error={message}>
          <InputGroup>
            <InputGroupInput
              id={inputId}
              inputMode="numeric"
              dir="ltr"
              value={text}
              aria-invalid={!!message}
              className="tabular-nums"
              onChange={(e) => {
                clear();
                setText(e.target.value);
                const percent = parsePercent(e.target.value);
                if (!Number.isNaN(percent)) onChange(percent);
              }}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText>%</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
        </FormField>
      </div>
    </div>
  );
}

/**
 * What the customer pays with this reduction, live: the normal price struck through, the
 * deal price and the saving. When the products chosen change the price, from the
 * cheapest combination to the dearest.
 */
export function DealPriceSummary({ percent, range }: { percent: number; range: DealPriceRange | null }) {
  const { t, rich, money } = useI18n();
  if (!range) {
    return <p className="rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">{t("admin.deals.priceEmpty")}</p>;
  }
  const rows = range.fixed
    ? [{ label: t("admin.deals.price"), pair: range.min }]
    : [
        { label: t("admin.deals.cheapest"), pair: range.min },
        { label: t("admin.deals.dearest"), pair: range.max },
      ];
  const saving = (pair: { original: number; price: number }) => <strong className="tabular-nums">{money(pair.original - pair.price)}</strong>;
  const ranged = !range.fixed && range.min.original - range.min.price !== range.max.original - range.max.price;

  return (
    <div className="rounded-xl bg-brand-soft p-4" aria-live="polite">
      <dl className="space-y-2.5">
        {rows.map(({ label, pair }) => (
          <div key={label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-lg font-bold">
              <DiscountedPrice price={pair.price} original={pair.original} percent={percent} />
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 border-t border-brand/50 pt-3 text-sm">
        {ranged
          ? rich("admin.deals.savingRange", { min: saving(range.min), max: saving(range.max) })
          : rich("admin.deals.saving", { amount: saving(range.min) })}
      </p>
    </div>
  );
}
