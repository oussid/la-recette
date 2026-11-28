"use client";

import { PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { productInput, type ProductInput, type SectionInput } from "@/lib/validators/menu";
import { deleteProductAction, saveProductAction } from "@/server/actions/admin";
import {
  EntityForm,
  FormSection,
  ImageUpload,
  MoneyInput,
  NumberInput,
  SelectInput,
  SlugInput,
  TextArea,
  TextInput,
  Toggle,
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
  const { data, set, isDirty } = useFormState<ProductInput>({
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
      deletion={{ what: "ce produit" }}
      aside={
        <>
          <FormSection title="Photo">
            <ImageUpload folder="products" currentPublicId={product?.imagePublicId ?? null} onChange={(img) => set("image", img)} />
          </FormSection>
          <FormSection title="Disponibilité">
            <Toggle
              label="En stock"
              hint="Épuisé, il reste sur la carte mais ne peut pas être commandé."
              checked={data.isAvailable ?? true}
              onChange={(v) => set("isAvailable", v)}
            />
            <Toggle label="Visible sur la carte" hint="Masqué, il disparaît de la carte." checked={data.isActive ?? true} onChange={(v) => set("isActive", v)} />
            <NumberInput
              label="Ordre d'affichage"
              name="sortOrder"
              hint="Dans sa catégorie, du plus petit au plus grand."
              value={data.sortOrder ?? 0}
              onChange={(v) => set("sortOrder", v)}
            />
          </FormSection>
        </>
      }
    >
      <FormSection title="Informations">
        <TextInput label="Nom" name="name" value={data.name} onChange={(v) => set("name", v)} required placeholder="ex. Cheese burger" />
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectInput
            label="Catégorie"
            name="categoryId"
            value={data.categoryId}
            onChange={(v) => set("categoryId", v)}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
          />
          <MoneyInput label="Prix de base" name="basePrice" hint="Sans les options payantes." value={data.basePrice} onChange={(v) => set("basePrice", v)} />
        </div>
        <TextArea
          label="Description"
          name="description"
          placeholder="Ce que le client lit sous le nom : ingrédients, taille…"
          value={data.description}
          onChange={(v) => set("description", v)}
        />
        <SlugInput value={data.slug} onChange={(v) => set("slug", v)} from={data.name} prefix="/product/" />
      </FormSection>

      <FormSection
        title="Options et suppléments"
        description={
          <>
            Chaque section propose un groupe d&apos;options. <strong className="text-foreground">Inclus</strong> : les choix sont offerts.{" "}
            <strong className="text-foreground">Payant</strong> : chaque choix est facturé à son prix. Pour 2 sauces offertes puis des
            sauces en plus, ajoutez une section de chaque.
          </>
        }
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
            Ajouter une section
          </Button>
        ) : (
          <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
            Créez d&apos;abord un groupe de{" "}
            <GuardedLink href="/admin/modifiers/sauce/new" className="font-semibold text-foreground underline underline-offset-2">
              sauces, suppléments ou options
            </GuardedLink>{" "}
            pour le proposer ici.
          </p>
        )}
      </FormSection>
    </EntityForm>
  );
}
