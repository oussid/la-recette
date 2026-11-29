"use client";

import type { Translations } from "@/i18n/content";
import { useI18n } from "@/i18n/client";
import { categoryInput, type CategoryInput } from "@/lib/validators/menu";
import { deleteCategoryAction, saveCategoryAction } from "@/server/actions/admin";
import { EntityForm, FormSection, ImageUpload, TextArea, TextInput, Toggle, TranslationSections, useFormState } from "./form";

type Category = {
  id: string;
  name: string;
  description: string | null;
  translations: Translations<"name" | "description">;
  isActive: boolean;
  imagePublicId: string | null;
  productCount: number;
};

export function CategoryForm({ category }: { category: Category | null }) {
  const { t } = useI18n();
  const { data, set, isDirty } = useFormState<CategoryInput>({
    name: category?.name ?? "",
    description: category?.description ?? "",
    translations: category?.translations ?? {},
    isActive: category?.isActive ?? true,
  });
  const products = category?.productCount ?? 0;

  return (
    <EntityForm
      id={category?.id}
      data={data}
      dirty={isDirty}
      schema={categoryInput}
      save={saveCategoryAction}
      remove={deleteCategoryAction}
      listHref="/admin/categories"
      deletion={{
        what: t("admin.categories.what"),
        blockedReason: products ? t("admin.categories.blocked", { products: t("admin.categories.products", { count: products }) }) : null,
      }}
      media={
        <FormSection title={t("admin.form.photo")}>
          <ImageUpload folder="categories" currentPublicId={category?.imagePublicId ?? null} onChange={(img) => set("image", img)} />
        </FormSection>
      }
      aside={
        <FormSection title={t("admin.form.publication")}>
          <Toggle
            label={t("admin.form.visibleOnMenu")}
            hint={t("admin.categories.visibleHint")}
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
          placeholder={t("admin.categories.namePlaceholder")}
        />
        <TextArea
          label={t("admin.form.description")}
          name="description"
          placeholder={t("admin.categories.descriptionPlaceholder")}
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
    </EntityForm>
  );
}
