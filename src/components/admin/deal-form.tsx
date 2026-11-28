"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { DealInput } from "@/lib/validators/menu";
import { deleteDealAction, saveDealAction } from "@/server/actions/admin";
import { CheckboxRow, DateTimeInput, EntityForm, ImageUpload, MoneyInput, NumberInput, TextArea, TextInput, Toggle, useFormState } from "./form-kit";

type Slot = DealInput["slots"][number];
type Deal = Omit<DealInput, "image" | "startsAt" | "endsAt"> & {
  id: string;
  imagePublicId: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
};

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
      <ImageUpload folder="deals" currentPublicId={deal?.imagePublicId ?? null} onChange={(img) => set("image", img)} />
      <TextInput label="Nom" value={data.name} onChange={(v) => set("name", v)} required />
      <TextInput label="Slug" value={data.slug} onChange={(v) => set("slug", v || undefined)} hint="Laisser vide pour le générer à partir du nom" />
      <TextArea label="Description" value={data.description} onChange={(v) => set("description", v)} />
      <MoneyInput label="Prix de l'offre" value={data.price} onChange={(v) => set("price", v)} />
      <NumberInput label="Ordre d'affichage" value={data.sortOrder ?? 0} onChange={(v) => set("sortOrder", v)} />
      <Toggle label="Active" checked={data.isActive ?? true} onChange={(v) => set("isActive", v)} />
      <div className="grid gap-5 sm:grid-cols-2">
        <DateTimeInput label="Début (facultatif)" value={data.startsAt as Date | null} onChange={(v) => set("startsAt", v)} />
        <DateTimeInput label="Fin (facultatif)" value={data.endsAt as Date | null} onChange={(v) => set("endsAt", v)} />
      </div>

      <h2>Choix du menu</h2>
      {data.slots.map((slot, i) => (
        <Card key={slot.id ?? `new-${i}`}>
          <CardContent className="space-y-4">
            <TextInput label="Intitulé du choix" value={slot.name} onChange={(v) => setSlot(i, { name: v })} required placeholder="ex. Votre boisson" />
            <div>
              <p className="text-sm font-semibold">Produits proposés</p>
              <p className="text-xs text-muted-foreground">Cochez les produits au choix ; le montant est le supplément éventuel.</p>
              <div className="mt-2 divide-y divide-border">
                {products.map((p) => {
                  const chosen = slot.products.find((sp) => sp.productId === p.id);
                  return (
                    <CheckboxRow key={p.id} label={p.name} checked={!!chosen} onChange={(on) => toggleProduct(i, p.id, on)}>
                      <div className="w-36 py-1.5">
                        <MoneyInput
                          label={`Supplément pour ${p.name}`}
                          hideLabel
                          value={chosen?.extraPrice ?? 0}
                          onChange={(v) => setSlot(i, { products: slot.products.map((sp) => (sp.productId === p.id ? { ...sp, extraPrice: v } : sp)) })}
                        />
                      </div>
                    </CheckboxRow>
                  );
                })}
              </div>
            </div>
            <Button variant="destructive" size="sm" onClick={() => set("slots", data.slots.filter((_, j) => j !== i))}>Retirer ce choix</Button>
          </CardContent>
        </Card>
      ))}
      <Button variant="secondary" onClick={() => set("slots", [...data.slots, { name: "", sortOrder: data.slots.length, products: [] }])}>
        Ajouter un choix
      </Button>
    </EntityForm>
  );
}
