"use client";

import { Button, Card, Field } from "@/components/ui";
import { MODIFIER_KIND_LABELS, type ModifierKind } from "@/lib/modifier-kinds";
import type { ProductInput, SectionInput } from "@/lib/validators/menu";
import { deleteProductAction, saveProductAction } from "@/server/actions/admin";
import { EntityForm, ImageUpload, MoneyInput, NumberInput, TextArea, TextInput, Toggle, useFormState } from "./form-kit";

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
        label: included ? `${group.name} (included)` : `Extra ${group.name.toLowerCase()}`,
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
      <Field label="Category">
        <select value={data.categoryId} onChange={(e) => set("categoryId", e.target.value)} required>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <TextInput label="Name" value={data.name} onChange={(v) => set("name", v)} required />
      <TextInput label="Slug" value={data.slug} onChange={(v) => set("slug", v || undefined)} hint="Leave empty to generate from the name" />
      <TextArea label="Description" value={data.description} onChange={(v) => set("description", v)} />
      <MoneyInput label="Base price" value={data.basePrice} onChange={(v) => set("basePrice", v)} />
      <NumberInput label="Sort order" value={data.sortOrder ?? 0} onChange={(v) => set("sortOrder", v)} />
      <Toggle label="In stock" checked={data.isAvailable ?? true} onChange={(v) => set("isAvailable", v)} />
      <Toggle label="Visible on menu" checked={data.isActive ?? true} onChange={(v) => set("isActive", v)} />
      <ImageUpload folder="products" currentPublicId={product?.imagePublicId ?? null} onChange={(img) => set("image", img)} />

      <h2>Options & add-ons</h2>
      <p className="text-sm text-neutral-500">
        Each section uses one group. The first <em>free</em> picks cost nothing (cheapest first). Use one section for included sauces and another for paid extra sauces.
      </p>
      {sections.map((s, i) => (
        <Card key={s.id ?? `new-${i}`} className="space-y-2">
          <p className="text-xs font-semibold uppercase text-orange-600">{s.freeQuantity > 0 ? "Comes with (included)" : "Customer can add (paid)"}</p>
          <Field label="Group">
            <select value={s.groupId} onChange={(e) => setSection(i, { groupId: e.target.value })}>
              {groups.map((g) => <option key={g.id} value={g.id}>{MODIFIER_KIND_LABELS[g.kind]} · {g.name}</option>)}
            </select>
          </Field>
          <TextInput label="Label shown to customer" value={s.label} onChange={(v) => setSection(i, { label: v })} required />
          <div className="grid grid-cols-2 gap-2">
            <NumberInput label="Min picks" value={s.minSelect} onChange={(v) => setSection(i, { minSelect: v })} />
            <NumberInput label="Max picks" min={1} value={s.maxSelect} onChange={(v) => setSection(i, { maxSelect: v })} />
            <NumberInput label="Free picks" value={s.freeQuantity} onChange={(v) => setSection(i, { freeQuantity: v })} />
            <NumberInput label="Max per option" min={1} value={s.maxPerOption ?? 1} onChange={(v) => setSection(i, { maxPerOption: v })} />
          </div>
          <Button variant="secondary" onClick={() => set("sections", sections.filter((_, j) => j !== i))}>Remove section</Button>
        </Card>
      ))}
      {groups.length ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => addSection(true)}>+ Comes with (included)</Button>
          <Button variant="secondary" onClick={() => addSection(false)}>+ Customer can add (paid)</Button>
        </div>
      ) : (
        <p className="text-sm text-neutral-500">Create sauce/extra/option groups first.</p>
      )}
    </EntityForm>
  );
}
