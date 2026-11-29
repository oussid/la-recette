"use client";

import { useState } from "react";
import { DiscountBadge, DiscountedPrice } from "@/components/discounted-price";
import { ArrowDownIcon, ArrowUpIcon, CloseIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import type { Translations } from "@/i18n/content";
import { dealSchedule } from "@/lib/menu";
import { dealPriceRange, discountedPrice } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { dealInput, type DealInput } from "@/lib/validators/menu";
import { deleteDealAction, saveDealAction } from "@/server/actions/admin";
import { DealScheduleBadge } from "./deal-schedule";
import { DealPriceSummary, DiscountPicker } from "./discount-picker";
import {
  DateTimeInput,
  EntityForm,
  FormSection,
  GroupError,
  ImageUpload,
  RowTranslations,
  TextArea,
  TextInput,
  Toggle,
  TranslationSections,
  useFormState,
  useListField,
} from "./form";
import { ProductPicker, type PickableProduct } from "./product-picker";

type Slot = DealInput["slots"][number];
type Deal = Omit<DealInput, "image" | "startsAt" | "endsAt" | "slots"> & {
  id: string;
  imagePublicId: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  slots: { id: string; name: string; translations: Translations<"name">; sortOrder: number; products: { productId: string }[] }[];
};

const blankSlot = (): Slot => ({ name: "", translations: {}, sortOrder: 0, products: [] });

export function DealForm({ deal, products }: { deal: Deal | null; products: PickableProduct[] }) {
  const { t } = useI18n();
  const { data, set, isDirty } = useFormState<DealInput>({
    name: deal?.name ?? "",
    description: deal?.description ?? "",
    translations: deal?.translations ?? {},
    discountPercent: deal?.discountPercent ?? 20,
    isActive: deal?.isActive ?? true,
    startsAt: deal?.startsAt ?? null,
    endsAt: deal?.endsAt ?? null,
    slots: deal?.slots.map(({ id, name, translations, sortOrder, products }) => ({
      id,
      name,
      translations,
      sortOrder,
      products: products.map(({ productId }) => ({ productId })),
    })) ?? [blankSlot()],
  });
  const slots = useListField(data.slots, (v) => set("slots", v));
  const [dated, setDated] = useState(Boolean(deal?.startsAt || deal?.endsAt));
  const startsAt = (data.startsAt as Date | null) ?? null;
  const endsAt = (data.endsAt as Date | null) ?? null;
  const byId = new Map(products.map((p) => [p.id, p]));
  const percent = data.discountPercent;
  // Priced like the menu: only what the customer can actually pick counts.
  const range = dealPriceRange(
    percent,
    data.slots.map((slot) =>
      slot.products.flatMap(({ productId }) => {
        const p = byId.get(productId);
        return p?.orderable ? [p.basePrice] : [];
      }),
    ),
  );

  return (
    <EntityForm
      id={deal?.id}
      data={data}
      dirty={isDirty}
      schema={dealInput}
      save={saveDealAction}
      remove={deleteDealAction}
      listHref="/admin/deals"
      deletion={{ what: t("admin.deals.what") }}
      media={
        <FormSection title={t("admin.form.photo")}>
          <ImageUpload folder="deals" currentPublicId={deal?.imagePublicId ?? null} onChange={(img) => set("image", img)} />
        </FormSection>
      }
      aside={
        <FormSection title={t("admin.form.publication")}>
          <Toggle
            label={t("admin.form.visibleOnMenu")}
            hint={t("admin.deals.visibleHint")}
            checked={data.isActive ?? true}
            onChange={(v) => set("isActive", v)}
          />
        </FormSection>
      }
    >
      <FormSection title={t("admin.form.information")}>
        <TextInput
          label={t("admin.form.name")}
          name="name"
          value={data.name}
          onChange={(v) => set("name", v)}
          required
          placeholder={t("admin.deals.namePlaceholder")}
        />
        <TextArea
          label={t("admin.form.description")}
          name="description"
          placeholder={t("admin.deals.descriptionPlaceholder")}
          value={data.description}
          onChange={(v) => set("description", v)}
        />
      </FormSection>
      <TranslationSections
        fields={{
          name: { label: t("admin.form.name"), source: data.name },
          description: { label: t("admin.form.description"), source: data.description, multiline: true },
        }}
        value={data.translations}
        onChange={(v) => set("translations", v)}
      />

      <FormSection
        title={t("admin.deals.discount")}
        description={t("admin.deals.discountHint")}
        action={<DiscountBadge percent={percent} className="px-2.5 py-1 text-sm" />}
      >
        <DiscountPicker value={percent} onChange={(v) => set("discountPercent", v)} />
        <DealPriceSummary percent={percent} range={range} />
      </FormSection>

      <FormSection title={t("admin.deals.period")} action={dated && <DealScheduleBadge schedule={dealSchedule({ startsAt, endsAt })} />}>
        <Toggle
          label={t("admin.deals.limit")}
          hint={t("admin.deals.limitHint")}
          checked={dated}
          onChange={(on) => {
            setDated(on);
            if (!on) {
              set("startsAt", null);
              set("endsAt", null);
            }
          }}
        />
        {dated && (
          <div className="grid gap-5 sm:grid-cols-2">
            <DateTimeInput
              label={t("admin.deals.start")}
              name="startsAt"
              hint={t("admin.deals.startHint")}
              value={startsAt}
              onChange={(v) => set("startsAt", v)}
            />
            <DateTimeInput label={t("admin.deals.end")} name="endsAt" hint={t("admin.deals.endHint")} value={endsAt} onChange={(v) => set("endsAt", v)} />
          </div>
        )}
      </FormSection>

      <FormSection title={t("admin.deals.slots")} description={t("admin.deals.slotsHint")}>
        {data.slots.map((slot, i) => (
          <SlotEditor
            key={slots.keys[i]}
            slot={slot}
            index={i}
            count={data.slots.length}
            products={products}
            byId={byId}
            percent={percent}
            onChange={(patch) => slots.update(i, patch)}
            onRemove={() => slots.remove(i)}
            onMove={(delta) => slots.move(i, delta)}
          />
        ))}
        <GroupError name="slots" />
        <Button variant="outline" className="w-full border-dashed" onClick={() => slots.add(blankSlot())}>
          <PlusIcon />
          {t("admin.deals.addSlot")}
        </Button>
      </FormSection>
    </EntityForm>
  );
}

/** One step of the deal ("Votre boisson"): its title and the products offered, each at its reduced price. */
function SlotEditor({
  slot,
  index,
  count,
  products,
  byId,
  percent,
  onChange,
  onRemove,
  onMove,
}: {
  slot: Slot;
  index: number;
  count: number;
  products: PickableProduct[];
  byId: ReadonlyMap<string, PickableProduct>;
  percent: number;
  onChange: (patch: Partial<Slot>) => void;
  onRemove: () => void;
  onMove: (delta: -1 | 1) => void;
}) {
  const { t } = useI18n();
  const [picking, setPicking] = useState(slot.products.length === 0);
  const path = `slots.${index}`;
  const chosen = slot.products.map((sp) => ({ ...sp, product: byId.get(sp.productId) }));

  const toggle = (productId: string, on: boolean) =>
    onChange({ products: on ? [...slot.products, { productId }] : slot.products.filter((p) => p.productId !== productId) });

  return (
    <div className="rounded-xl border border-border">
      <div className="flex items-center gap-1 border-b border-border py-2 ps-4 pe-2">
        <p className="flex-1 text-sm font-semibold text-muted-foreground">{t("admin.deals.slot", { n: index + 1 })}</p>
        <IconButton label={t("admin.deals.slotMoveUp")} size="icon-sm" disabled={index === 0} onClick={() => onMove(-1)} className="text-muted-foreground">
          <ArrowUpIcon className="size-4" />
        </IconButton>
        <IconButton label={t("admin.deals.slotMoveDown")} size="icon-sm" disabled={index === count - 1} onClick={() => onMove(1)} className="text-muted-foreground">
          <ArrowDownIcon className="size-4" />
        </IconButton>
        <IconButton label={t("admin.deals.slotRemove")} size="icon-sm" onClick={onRemove} className="text-muted-foreground hover:text-destructive">
          <TrashIcon className="size-4" />
        </IconButton>
      </div>

      <div className="space-y-4 p-4">
        <TextInput
          label={t("admin.deals.slotName")}
          name={`${path}.name`}
          value={slot.name}
          onChange={(name) => onChange({ name })}
          required
          placeholder={t("admin.deals.slotPlaceholder")}
        />
        <RowTranslations
          field="name"
          label={t("admin.deals.slotName")}
          source={slot.name}
          name={`${path}.translations`}
          value={slot.translations}
          onChange={(translations) => onChange({ translations })}
        />

        <div className="space-y-2">
          <p className="text-sm font-semibold">{t("admin.deals.slotProducts")}</p>
          {chosen.length > 0 && (
            <ul className="divide-y divide-border rounded-xl ring-1 ring-border">
              {chosen.map(({ productId, product }) => (
                <li key={productId} className={cn("flex items-center gap-3 py-2 ps-4 pe-2", product && !product.orderable && "text-muted-foreground")}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{product?.name ?? t("admin.deals.deletedProduct")}</span>
                    {product && <span className="block truncate text-xs text-muted-foreground">{product.categoryName}</span>}
                  </span>
                  {product && !product.orderable && <Badge>{t("admin.list.unavailable")}</Badge>}
                  {product && (
                    <DiscountedPrice
                      price={discountedPrice(product.basePrice, percent)}
                      original={product.basePrice}
                      className="shrink-0 flex-col items-end gap-0 text-sm font-semibold sm:flex-row sm:items-baseline sm:gap-x-1.5"
                    />
                  )}
                  <IconButton
                    label={t("admin.deals.removeProduct", { name: product?.name ?? t("admin.deals.thisProduct") })}
                    size="icon-sm" onClick={() => toggle(productId, false)} className="text-muted-foreground hover:text-destructive">
                    <CloseIcon className="size-4" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
          <GroupError name={`${path}.products`} />
          {picking ? (
            <ProductPicker products={products} selected={new Set(slot.products.map((p) => p.productId))} onToggle={toggle} onDone={() => setPicking(false)} />
          ) : (
            <Button variant="secondary" size="sm" onClick={() => setPicking(true)}>
              <PlusIcon className="size-4" />
              {t(chosen.length ? "admin.deals.editProducts" : "admin.deals.pickProducts")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
