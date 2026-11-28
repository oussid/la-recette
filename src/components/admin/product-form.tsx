"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MODIFIER_KIND_LABELS, type ModifierKind } from "@/lib/modifier-kinds";
import type { ProductInput, SectionInput } from "@/lib/validators/menu";
import { deleteProductAction, saveProductAction } from "@/server/actions/admin";
import { EntityForm, ImageUpload, MoneyInput, NumberInput, SelectInput, TextArea, TextInput, Toggle, useFormState } from "./form-kit";

type Product = Omit<ProductInput, "image"> & { id: string; imagePublicId: string | null; sections: (SectionInput & { id: string })[] };
type Group = { id: string; name: string; kind: ModifierKind };

export function ProductForm({
  product,
  categories,
  groups,
}: {
  product: Product | null;
  categories: { id: string; name: string }[];
  groups: Group[];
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
      product?.sections.map(({ id, groupId, label, minSelect, maxSelect, freeQuantity, maxPerOption, sortOrder }) => ({
        id, groupId, label, minSelect, maxSelect, freeQuantity, maxPerOption, sortOrder,
      })) ?? [],
  });
  const sections = data.sections ?? [];
  const setSection = (i: number, patch: Partial<SectionInput>) =>
    set("sections", sections.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  function addSection(included: boolean) {
    const group = groups[0];
    if (!group) return;
    set("sections", [
      ...sections,
      {
        groupId: group.id,
        label: included ? `${group.name} (inclus)` : `${group.name} en plus`,
        minSelect: 0,
        maxSelect: included ? 2 : 3,
        freeQuantity: included ? 2 : 0,
        maxPerOption: 1,
        sortOrder: sections.length,
      },
    ]);
  }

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

      <h2>Options et suppléments</h2>
      <p className="text-sm text-muted-foreground">
        Chaque section utilise un groupe. Les premiers choix <em>offerts</em> ne coûtent rien (les moins chers d&apos;abord). Utilisez une section pour les sauces incluses et une autre pour les sauces payantes en plus.
      </p>
      {sections.map((s, i) => (
        <Card key={s.id ?? `new-${i}`}>
          <CardContent className="space-y-4">
            <p className="text-xs font-semibold uppercase text-muted-foreground">{s.freeQuantity > 0 ? "Inclus" : "En plus (payant)"}</p>
            <SelectInput
              label="Groupe"
              value={s.groupId}
              onChange={(v) => setSection(i, { groupId: v })}
              options={groups.map((g) => ({ value: g.id, label: `${MODIFIER_KIND_LABELS[g.kind]} · ${g.name}` }))}
            />
            <TextInput label="Intitulé affiché au client" value={s.label} onChange={(v) => setSection(i, { label: v })} required />
            <div className="grid grid-cols-2 gap-3">
              <NumberInput label="Choix min." value={s.minSelect} onChange={(v) => setSection(i, { minSelect: v })} />
              <NumberInput label="Choix max." min={1} value={s.maxSelect} onChange={(v) => setSection(i, { maxSelect: v })} />
              <NumberInput label="Choix offerts" value={s.freeQuantity} onChange={(v) => setSection(i, { freeQuantity: v })} />
              <NumberInput label="Max. par option" min={1} value={s.maxPerOption ?? 1} onChange={(v) => setSection(i, { maxPerOption: v })} />
            </div>
            <Button variant="destructive" size="sm" onClick={() => set("sections", sections.filter((_, j) => j !== i))}>Retirer la section</Button>
          </CardContent>
        </Card>
      ))}
      {groups.length ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => addSection(true)}>+ Inclus</Button>
          <Button variant="secondary" onClick={() => addSection(false)}>+ En plus (payant)</Button>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Créez d&apos;abord des groupes de sauces, suppléments ou options.</p>
      )}
    </EntityForm>
  );
}
