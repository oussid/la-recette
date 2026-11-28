"use client";

import { Button, Card, Field } from "@/components/ui";
import type { DealInput } from "@/lib/validators/menu";
import { deleteDealAction, saveDealAction } from "@/server/actions/admin";
import { EntityForm, ImageUpload, MoneyInput, NumberInput, TextArea, TextInput, Toggle, useFormState } from "./form-kit";

type Slot = DealInput["slots"][number];
type Deal = Omit<DealInput, "image" | "startsAt" | "endsAt"> & {
  id: string;
  imagePublicId: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
};

/** <input type="datetime-local"> value in local time. */
const toLocal = (d: Date | null | undefined) =>
  d ? new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) : "";

export function DealForm({ deal, products }: { deal: Deal | null; products: { id: string; name: string }[] }) {
  const [data, set] = useFormState<DealInput>({
    name: deal?.name ?? "",
    slug: deal?.slug,
    description: deal?.description ?? "",
    price: deal?.price ?? 0,
    isActive: deal?.isActive ?? true,
    sortOrder: deal?.sortOrder ?? 0,
    startsAt: deal?.startsAt ?? null,
    endsAt: deal?.endsAt ?? null,
    slots: deal?.slots ?? [{ name: "", sortOrder: 0, products: [] }],
  });
  const setSlot = (i: number, patch: Partial<Slot>) => set("slots", data.slots.map((s, j) => (j === i ? { ...s, ...patch } : s)));

  function toggleProduct(i: number, productId: string, on: boolean) {
    const slot = data.slots[i];
    setSlot(i, {
      products: on ? [...slot.products, { productId, extraPrice: 0 }] : slot.products.filter((p) => p.productId !== productId),
    });
  }

  return (
    <EntityForm id={deal?.id} data={data} save={saveDealAction} remove={deleteDealAction} listHref="/admin/deals">
      <TextInput label="Nom" value={data.name} onChange={(v) => set("name", v)} required />
      <TextInput label="Slug" value={data.slug} onChange={(v) => set("slug", v || undefined)} hint="Laisser vide pour le générer à partir du nom" />
      <TextArea label="Description" value={data.description} onChange={(v) => set("description", v)} />
      <MoneyInput label="Prix de l'offre" value={data.price} onChange={(v) => set("price", v)} />
      <NumberInput label="Ordre d'affichage" value={data.sortOrder ?? 0} onChange={(v) => set("sortOrder", v)} />
      <Toggle label="Active" checked={data.isActive ?? true} onChange={(v) => set("isActive", v)} />
      <div className="grid grid-cols-2 gap-2">
        <Field label="Début (facultatif)">
          <input type="datetime-local" value={toLocal(data.startsAt as Date | null)} onChange={(e) => set("startsAt", e.target.value ? new Date(e.target.value) : null)} />
        </Field>
        <Field label="Fin (facultatif)">
          <input type="datetime-local" value={toLocal(data.endsAt as Date | null)} onChange={(e) => set("endsAt", e.target.value ? new Date(e.target.value) : null)} />
        </Field>
      </div>
      <ImageUpload folder="deals" currentPublicId={deal?.imagePublicId ?? null} onChange={(img) => set("image", img)} />

      <h2>Choix du menu</h2>
      {data.slots.map((slot, i) => (
        <Card key={slot.id ?? `new-${i}`} className="space-y-2">
          <TextInput label="Intitulé du choix" value={slot.name} onChange={(v) => setSlot(i, { name: v })} required placeholder="ex. Votre boisson" />
          <p className="text-sm font-medium">Produits proposés (+ supplément)</p>
          {products.map((p) => {
            const chosen = slot.products.find((sp) => sp.productId === p.id);
            return (
              <div key={p.id} className="flex items-center gap-2">
                <Toggle label={p.name} checked={!!chosen} onChange={(on) => toggleProduct(i, p.id, on)} />
                {chosen && (
                  <div className="ml-auto w-32">
                    <MoneyInput
                      label="+"
                      value={chosen.extraPrice ?? 0}
                      onChange={(v) => setSlot(i, { products: slot.products.map((sp) => (sp.productId === p.id ? { ...sp, extraPrice: v } : sp)) })}
                    />
                  </div>
                )}
              </div>
            );
          })}
          <Button variant="secondary" onClick={() => set("slots", data.slots.filter((_, j) => j !== i))}>Retirer ce choix</Button>
        </Card>
      ))}
      <Button variant="secondary" onClick={() => set("slots", [...data.slots, { name: "", sortOrder: data.slots.length, products: [] }])}>
        Ajouter un choix
      </Button>
    </EntityForm>
  );
}
