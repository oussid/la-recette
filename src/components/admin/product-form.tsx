"use client";

import Link from "next/link";
import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import type { ProductInput, SectionInput } from "@/lib/validators/menu";
import { deleteProductAction, saveProductAction } from "@/server/actions/admin";
import { EntityForm, ImageUpload, MoneyInput, NumberInput, SelectInput, TextArea, TextInput, Toggle, useFormState } from "./form-kit";
import { newSection, SectionEditor, type SectionGroup } from "./section-editor";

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
  const [data, set] = useFormState<ProductInput>({
    categoryId: product?.categoryId ?? categories[0]?.id ?? "",
    name: product?.name ?? "",
    slug: product?.slug,
    description: product?.description ?? "",
    basePrice: product?.basePrice ?? 0,
    isAvailable: product?.isAvailable ?? true,
    isActive: product?.isActive ?? true,
    sortOrder: product?.sortOrder ?? 0,
    sections:
      product?.sections.map(({ id, groupId, label, included, minSelect, maxSelect, maxPerOption, sortOrder }) => ({
        id, groupId, label, included, minSelect, maxSelect, maxPerOption, sortOrder,
      })) ?? [],
  });
  const sections = data.sections ?? [];
  const setSection = (i: number, patch: Partial<SectionInput>) =>
    set("sections", sections.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  return (
    <EntityForm id={product?.id} data={data} save={saveProductAction} remove={deleteProductAction} listHref="/admin/products">
      <ImageUpload folder="products" currentPublicId={product?.imagePublicId ?? null} onChange={(img) => set("image", img)} />
      <SelectInput
        label="Catégorie"
        value={data.categoryId}
        onChange={(v) => set("categoryId", v)}
        options={categories.map((c) => ({ value: c.id, label: c.name }))}
      />
      <TextInput label="Nom" value={data.name} onChange={(v) => set("name", v)} required />
      <TextInput label="Slug" value={data.slug} onChange={(v) => set("slug", v || undefined)} hint="Laisser vide pour le générer à partir du nom" />
      <TextArea label="Description" value={data.description} onChange={(v) => set("description", v)} />
      <MoneyInput label="Prix de base" value={data.basePrice} onChange={(v) => set("basePrice", v)} />
      <NumberInput label="Ordre d'affichage" value={data.sortOrder ?? 0} onChange={(v) => set("sortOrder", v)} />
      <Toggle label="En stock" hint="Épuisé : visible sur la carte mais pas commandable" checked={data.isAvailable ?? true} onChange={(v) => set("isAvailable", v)} />
      <Toggle label="Visible sur la carte" checked={data.isActive ?? true} onChange={(v) => set("isActive", v)} />

      <section className="space-y-4 border-t border-border pt-6">
        <div>
          <h2>Options et suppléments</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Chaque section propose un groupe d&apos;options. <strong className="text-foreground">Inclus</strong> : les choix sont
            offerts. <strong className="text-foreground">Payant</strong> : chaque choix est facturé à son prix. Pour 2 sauces offertes
            puis des sauces en plus, ajoutez une section de chaque.
          </p>
        </div>
        {sections.map((s, i) => (
          <SectionEditor
            key={s.id ?? `new-${i}`}
            section={s}
            groups={groups}
            onChange={(patch) => setSection(i, patch)}
            onRemove={() => set("sections", sections.filter((_, j) => j !== i))}
          />
        ))}
        {groups.length ? (
          <Button
            variant="outline"
            size="lg"
            className="border-dashed"
            onClick={() => set("sections", [...sections, newSection(groups[0], sections.length)])}
          >
            <PlusIcon />
            Ajouter une section
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">
            Créez d&apos;abord un groupe de{" "}
            <Link href="/admin/modifiers/sauce" className="font-semibold text-foreground underline underline-offset-2">
              sauces, suppléments ou options
            </Link>
            .
          </p>
        )}
      </section>
    </EntityForm>
  );
}
