"use client";

import { plural } from "@/lib/text";
import { categoryInput, type CategoryInput } from "@/lib/validators/menu";
import { deleteCategoryAction, saveCategoryAction } from "@/server/actions/admin";
import { EntityForm, FormSection, ImageUpload, TextArea, TextInput, Toggle, useFormState } from "./form";

type Category = {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  imagePublicId: string | null;
  productCount: number;
};

export function CategoryForm({ category }: { category: Category | null }) {
  const { data, set, isDirty } = useFormState<CategoryInput>({
    name: category?.name ?? "",
    description: category?.description ?? "",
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
        what: "cette catégorie",
        blockedReason: products
          ? `Elle contient ${plural(products, "produit")} : déplacez-les dans une autre catégorie ou supprimez-les d'abord.`
          : null,
      }}
      aside={
        <>
          <FormSection title="Photo">
            <ImageUpload folder="categories" currentPublicId={category?.imagePublicId ?? null} onChange={(img) => set("image", img)} />
          </FormSection>
          <FormSection title="Publication">
            <Toggle
              label="Visible sur la carte"
              hint="Masquée, la rubrique et ses produits disparaissent de la carte."
              checked={data.isActive ?? true}
              onChange={(v) => set("isActive", v)}
            />
          </FormSection>
        </>
      }
    >
      <FormSection title="Informations">
        <TextInput label="Nom" name="name" value={data.name} onChange={(v) => set("name", v)} required placeholder="ex. Burgers" />
        <TextArea
          label="Description"
          name="description"
          placeholder="Une phrase sous le titre de la rubrique (facultatif)"
          value={data.description}
          onChange={(v) => set("description", v)}
        />
      </FormSection>
    </EntityForm>
  );
}
