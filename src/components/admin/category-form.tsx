"use client";

import type { CategoryInput } from "@/lib/validators/menu";
import { deleteCategoryAction, saveCategoryAction } from "@/server/actions/admin";
import { EntityForm, ImageUpload, NumberInput, TextArea, TextInput, Toggle, useFormState } from "./form-kit";

type Category = { id: string; name: string; slug: string; description: string | null; sortOrder: number; isActive: boolean; imagePublicId: string | null };

export function CategoryForm({ category }: { category: Category | null }) {
  const [data, set] = useFormState<CategoryInput>({
    name: category?.name ?? "",
    slug: category?.slug,
    description: category?.description ?? "",
    sortOrder: category?.sortOrder ?? 0,
    isActive: category?.isActive ?? true,
  });
  return (
    <EntityForm id={category?.id} data={data} save={saveCategoryAction} remove={deleteCategoryAction} listHref="/admin/categories">
      <TextInput label="Nom" value={data.name} onChange={(v) => set("name", v)} required />
      <TextInput label="Slug" value={data.slug} onChange={(v) => set("slug", v || undefined)} hint="Laisser vide pour le générer à partir du nom" />
      <TextArea label="Description" value={data.description} onChange={(v) => set("description", v)} />
      <NumberInput label="Ordre d'affichage" value={data.sortOrder ?? 0} onChange={(v) => set("sortOrder", v)} />
      <Toggle label="Active" checked={data.isActive ?? true} onChange={(v) => set("isActive", v)} />
      <ImageUpload folder="categories" currentPublicId={category?.imagePublicId ?? null} onChange={(img) => set("image", img)} />
    </EntityForm>
  );
}
