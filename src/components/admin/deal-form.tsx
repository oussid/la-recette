"use client";

import { useState } from "react";
import { ArrowDownIcon, ArrowUpIcon, CloseIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { Button, IconButton } from "@/components/ui/button";
import { dealSchedule } from "@/lib/menu";
import { dealInput, type DealInput } from "@/lib/validators/menu";
import { deleteDealAction, saveDealAction } from "@/server/actions/admin";
import { DealScheduleBadge } from "./deal-schedule";
import {
  DateTimeInput,
  EntityForm,
  FormSection,
  GroupError,
  ImageUpload,
  MoneyInput,
  NumberInput,
  SlugInput,
  TextArea,
  TextInput,
  Toggle,
  useFormState,
  useListField,
} from "./form";
import { ProductPicker, type PickableProduct } from "./product-picker";

type Slot = DealInput["slots"][number];
type Deal = Omit<DealInput, "image" | "startsAt" | "endsAt" | "slots"> & {
  id: string;
  imagePublicId: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  slots: { id: string; name: string; sortOrder: number; products: { productId: string; extraPrice: number }[] }[];
};

const blankSlot = (): Slot => ({ name: "", sortOrder: 0, products: [] });

export function DealForm({ deal, products }: { deal: Deal | null; products: PickableProduct[] }) {
  const { data, set, isDirty } = useFormState<DealInput>({
    name: deal?.name ?? "",
    slug: deal?.slug,
    description: deal?.description ?? "",
    price: deal?.price ?? 0,
    isActive: deal?.isActive ?? true,
    sortOrder: deal?.sortOrder ?? 0,
    startsAt: deal?.startsAt ?? null,
    endsAt: deal?.endsAt ?? null,
    slots: deal?.slots.map(({ id, name, sortOrder, products }) => ({
      id,
      name,
      sortOrder,
      products: products.map(({ productId, extraPrice }) => ({ productId, extraPrice })),
    })) ?? [blankSlot()],
  });
  const slots = useListField(data.slots, (v) => set("slots", v));
  const [dated, setDated] = useState(Boolean(deal?.startsAt || deal?.endsAt));
  const startsAt = (data.startsAt as Date | null) ?? null;
  const endsAt = (data.endsAt as Date | null) ?? null;

  return (
    <EntityForm
      id={deal?.id}
      data={data}
      dirty={isDirty}
      schema={dealInput}
      save={saveDealAction}
      remove={deleteDealAction}
      listHref="/admin/deals"
      deletion={{ what: "cette offre" }}
      aside={
        <>
          <FormSection title="Photo">
            <ImageUpload folder="deals" currentPublicId={deal?.imagePublicId ?? null} onChange={(img) => set("image", img)} />
          </FormSection>
          <FormSection title="Publication">
            <Toggle
              label="Visible sur la carte"
              hint="Masquée, l'offre disparaît de la carte, quelles que soient ses dates."
              checked={data.isActive ?? true}
              onChange={(v) => set("isActive", v)}
            />
            <NumberInput label="Ordre d'affichage" name="sortOrder" hint="Parmi les offres, du plus petit au plus grand." value={data.sortOrder ?? 0} onChange={(v) => set("sortOrder", v)} />
          </FormSection>
        </>
      }
    >
      <FormSection title="Informations">
        <TextInput label="Nom" name="name" value={data.name} onChange={(v) => set("name", v)} required placeholder="ex. Menu Maxi" />
        <MoneyInput label="Prix de l'offre" name="price" hint="Avant les suppléments éventuels des produits choisis." value={data.price} onChange={(v) => set("price", v)} />
        <TextArea label="Description" name="description" placeholder="Ce que comprend l'offre" value={data.description} onChange={(v) => set("description", v)} />
        <SlugInput value={data.slug} onChange={(v) => set("slug", v)} from={data.name} prefix="/deal/" />
      </FormSection>

      <FormSection title="Période" action={dated && <DealScheduleBadge schedule={dealSchedule({ startsAt, endsAt })} />}>
        <Toggle
          label="Limiter dans le temps"
          hint="Sinon, l'offre est proposée tant qu'elle est visible."
          checked={dated}
          onChange={(on) => {
            setDated(on);
            if (!on) {
              set("startsAt", null);
              set("endsAt", null);
            }
          }}
        />
        {dated && (
          <div className="grid gap-5 sm:grid-cols-2">
            <DateTimeInput label="Début" name="startsAt" hint="Vide : dès maintenant." value={startsAt} onChange={(v) => set("startsAt", v)} />
            <DateTimeInput label="Fin" name="endsAt" hint="Vide : sans fin." value={endsAt} onChange={(v) => set("endsAt", v)} />
          </div>
        )}
      </FormSection>

      <FormSection title="Choix du menu" description="Pour chaque étape, le client choisit un des produits proposés.">
        {data.slots.map((slot, i) => (
          <SlotEditor
            key={slots.keys[i]}
            slot={slot}
            index={i}
            count={data.slots.length}
            products={products}
            onChange={(patch) => slots.update(i, patch)}
            onRemove={() => slots.remove(i)}
            onMove={(delta) => slots.move(i, delta)}
          />
        ))}
        <GroupError name="slots" />
        <Button variant="outline" className="w-full border-dashed" onClick={() => slots.add(blankSlot())}>
          <PlusIcon />
          Ajouter un choix
        </Button>
      </FormSection>
    </EntityForm>
  );
}

/** One step of the deal ("Votre boisson"): its title and the products offered, each with an optional supplement. */
function SlotEditor({
  slot,
  index,
  count,
  products,
  onChange,
  onRemove,
  onMove,
}: {
  slot: Slot;
  index: number;
  count: number;
  products: PickableProduct[];
  onChange: (patch: Partial<Slot>) => void;
  onRemove: () => void;
  onMove: (delta: -1 | 1) => void;
}) {
  const [picking, setPicking] = useState(slot.products.length === 0);
  const path = `slots.${index}`;
  const byId = new Map(products.map((p) => [p.id, p]));
  const chosen = slot.products.map((sp, j) => ({ ...sp, j, product: byId.get(sp.productId) }));

  const toggle = (productId: string, on: boolean) =>
    onChange({
      products: on ? [...slot.products, { productId, extraPrice: 0 }] : slot.products.filter((p) => p.productId !== productId),
    });

  return (
    <div className="rounded-xl border border-border">
      <div className="flex items-center gap-1 border-b border-border py-2 pl-4 pr-2">
        <p className="flex-1 text-sm font-semibold text-muted-foreground">Choix {index + 1}</p>
        <IconButton label="Monter le choix" size="icon-sm" disabled={index === 0} onClick={() => onMove(-1)} className="text-muted-foreground">
          <ArrowUpIcon className="size-4" />
        </IconButton>
        <IconButton label="Descendre le choix" size="icon-sm" disabled={index === count - 1} onClick={() => onMove(1)} className="text-muted-foreground">
          <ArrowDownIcon className="size-4" />
        </IconButton>
        <IconButton label="Retirer le choix" size="icon-sm" onClick={onRemove} className="text-muted-foreground hover:text-destructive">
          <TrashIcon className="size-4" />
        </IconButton>
      </div>

      <div className="space-y-4 p-4">
        <TextInput label="Intitulé" name={`${path}.name`} value={slot.name} onChange={(name) => onChange({ name })} required placeholder="ex. Votre boisson" />

        <div className="space-y-2">
          <p className="text-sm font-semibold">Produits proposés</p>
          {chosen.length > 0 && (
            <ul className="divide-y divide-border rounded-xl ring-1 ring-border">
              {chosen.map(({ productId, extraPrice, j, product }) => (
                <li key={productId} className="flex items-center gap-3 py-2 pl-4 pr-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{product?.name ?? "Produit supprimé"}</span>
                    {product && <span className="block truncate text-xs text-muted-foreground">{product.categoryName}</span>}
                  </span>
                  <div className="w-32 shrink-0">
                    <MoneyInput
                      label={`Supplément pour ${product?.name ?? "ce produit"}`}
                      hideLabel
                      name={`${path}.products.${j}.extraPrice`}
                      value={extraPrice ?? 0}
                      onChange={(v) => onChange({ products: slot.products.map((sp) => (sp.productId === productId ? { ...sp, extraPrice: v } : sp)) })}
                    />
                  </div>
                  <IconButton label={`Retirer ${product?.name ?? "ce produit"}`} size="icon-sm" onClick={() => toggle(productId, false)} className="text-muted-foreground hover:text-destructive">
                    <CloseIcon className="size-4" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
          {chosen.length > 0 && <p className="text-xs text-muted-foreground">Le montant est le supplément payé en choisissant ce produit (0 = sans supplément).</p>}
          <GroupError name={`${path}.products`} />
          {picking ? (
            <ProductPicker products={products} selected={new Set(slot.products.map((p) => p.productId))} onToggle={toggle} onDone={() => setPicking(false)} />
          ) : (
            <Button variant="secondary" size="sm" onClick={() => setPicking(true)}>
              <PlusIcon className="size-4" />
              {chosen.length ? "Ajouter ou retirer des produits" : "Choisir des produits"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
