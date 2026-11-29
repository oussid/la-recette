"use client";

import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { productInput, type ProductInput, type SectionInput } from "@/lib/validators/menu";
import { deleteProductAction, saveProductAction } from "@/server/actions/admin";
import {
  EntityForm,
  FormSection,
  ImageUpload,
  MoneyInput,
  SelectInput,
  TextArea,
  TextInput,
  Toggle,
  TranslationSections,
  useFormState,
  useListField,
} from "./form";
import { newSection, SectionEditor, type SectionGroup } from "./section-editor";
import { GuardedLink } from "./shell/unsaved-changes";

type Product = Omit<ProductInput, "image"> & { id: string; imagePublicId: string | null; sections: (SectionInput & { id: string })[] };

export function ProductForm({
  product,
  categories,
  groups,
}: {
  product: Product | null;
  categories: { id: string; name: string }[];
  groups: SectionGroup[];
}) {
  const { t, rich } = useI18n();
  const { data, set, isDirty } = useFormState<ProductInput>({
    categoryId: product?.categoryId ?? categories[0]?.id ?? "",
    name: product?.name ?? "",
    description: product?.description ?? "",
    translations: product?.translations ?? {},
    basePrice: product?.basePrice ?? 0,
    isAvailable: product?.isAvailable ?? true,
    isActive: product?.isActive ?? true,
    sections:
      product?.sections.map(({ id, groupId, label, translations, included, minSelect, maxSelect, maxPerOption, sortOrder }) => ({
        id, groupId, label, translations, included, minSelect, maxSelect, maxPerOption, sortOrder,
      })) ?? [],
  });
  const sectionList = data.sections ?? [];
  const sections = useListField(sectionList, (v) => set("sections", v));

  return (
    <EntityForm
      id={product?.id}
      data={data}
      dirty={isDirty}
      schema={productInput}
      save={saveProductAction}
      remove={deleteProductAction}
      listHref="/admin/products"
      deletion={{ what: t("admin.products.what") }}
      media={
        <FormSection title={t("admin.form.photo")}>
          <ImageUpload folder="products" currentPublicId={product?.imagePublicId ?? null} onChange={(img) => set("image", img)} />
        </FormSection>
      }
      aside={
        <FormSection title={t("admin.products.availability")}>
          <Toggle
            label={t("admin.products.inStock")}
            hint={t("admin.products.inStockHint")}
            checked={data.isAvailable ?? true}
            onChange={(v) => set("isAvailable", v)}
          />
          <Toggle
            label={t("admin.form.visibleOnMenu")}
            hint={t("admin.products.visibleHint")}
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
          placeholder={t("admin.products.namePlaceholder")}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectInput
            label={t("admin.products.category")}
            name="categoryId"
            value={data.categoryId}
            onChange={(v) => set("categoryId", v)}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />
          <MoneyInput
            label={t("admin.products.basePrice")}
            name="basePrice"
            hint={t("admin.products.basePriceHint")}
            value={data.basePrice}
            onChange={(v) => set("basePrice", v)}
          />
        </div>
        <TextArea
          label={t("admin.form.description")}
          name="description"
          placeholder={t("admin.products.descriptionPlaceholder")}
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
        title={t("admin.products.options")}
        description={rich("admin.products.optionsHint", {
          included: <strong className="text-foreground">{t("admin.sections.included")}</strong>,
          paid: <strong className="text-foreground">{t("admin.sections.paid")}</strong>,
        })}
      >
        {sectionList.length > 0 && (
          <div className="space-y-3">
            {sectionList.map((s, i) => (
              <SectionEditor
                key={sections.keys[i]}
                section={s}
                index={i}
                count={sectionList.length}
                groups={groups}
                defaultOpen={!s.id}
                onChange={(patch) => sections.update(i, patch)}
                onRemove={() => sections.remove(i)}
                onMove={(delta) => sections.move(i, delta)}
              />
            ))}
          </div>
        )}
        {groups.length ? (
          <Button variant="outline" className="w-full border-dashed" onClick={() => sections.add(newSection(groups[0], sectionList.length))}>
            <PlusIcon />
            {t("admin.products.addSection")}
          </Button>
        ) : (
          <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
            {rich("admin.products.noGroups", {
              link: (
                <GuardedLink href="/admin/modifiers/sauce/new" className="font-semibold text-foreground underline underline-offset-2">
                  {t("admin.products.noGroupsLink")}
                </GuardedLink>
              ),
            })}
          </p>
        )}
      </FormSection>
    </EntityForm>
  );
}
