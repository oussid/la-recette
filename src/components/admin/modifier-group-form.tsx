"use client";

import { useState } from "react";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { Button, IconButton } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { MODIFIER_KIND_LABELS, type ModifierKind } from "@/lib/modifier-kinds";
import { plural } from "@/lib/text";
import { modifierGroupInput, type ModifierGroupInput } from "@/lib/validators/menu";
import { deleteModifierGroupAction, saveModifierGroupAction } from "@/server/actions/admin";
import { EntityForm, FormSection, GroupError, MoneyInput, NumberInput, TextInput, Toggle, useFormState, useListField } from "./form";

type Option = ModifierGroupInput["options"][number];
type Group = { id: string; name: string; sortOrder: number; isActive: boolean; usedBy: number; options: (Option & { id: string })[] };

const blankOption = (): Option => ({ name: "", price: 0, isAvailable: true, sortOrder: 0 });

export function ModifierGroupForm({ kind, group }: { kind: ModifierKind; group: Group | null }) {
  const { data, set, isDirty } = useFormState<ModifierGroupInput>({
    name: group?.name ?? "",
    kind,
    sortOrder: group?.sortOrder ?? 0,
    isActive: group?.isActive ?? true,
    options: group?.options.map(({ id, name, price, isAvailable, sortOrder }) => ({ id, name, price, isAvailable, sortOrder })) ?? [blankOption()],
  });
  const options = useListField(data.options, (v) => set("options", v));
  // Focus goes to a row's name only when the admin adds it, not on page load.
  const [added, setAdded] = useState(false);
  const usedBy = group?.usedBy ?? 0;

  return (
    <EntityForm
      id={group?.id}
      data={data}
      dirty={isDirty}
      schema={modifierGroupInput}
      save={saveModifierGroupAction}
      remove={deleteModifierGroupAction}
      listHref={`/admin/modifiers/${kind}`}
      deletion={{
        what: "ce groupe",
        blockedReason: usedBy
          ? `Il est proposé dans ${plural(usedBy, "section de produit", "sections de produits")} : retirez-le de ces produits avant de le supprimer.`
          : null,
      }}
      aside={
        <FormSection title="Publication">
          <Toggle
            label="Visible sur la carte"
            hint="Masqué, ses options ne sont plus proposées sur les produits."
            checked={data.isActive ?? true}
            onChange={(v) => set("isActive", v)}
          />
          <NumberInput label="Ordre d'affichage" name="sortOrder" hint="Parmi les groupes du même type." value={data.sortOrder ?? 0} onChange={(v) => set("sortOrder", v)} />
        </FormSection>
      }
    >
      <FormSection title="Groupe" description={`Type : ${MODIFIER_KIND_LABELS[kind]}.`}>
        <TextInput label="Nom du groupe" name="name" value={data.name} onChange={(v) => set("name", v)} required placeholder="ex. Sauces, Gratiné" />
      </FormSection>

      <FormSection
        title="Options"
        description="Le prix ne compte que dans les sections payantes d'un produit ; dans une section incluse, l'option est offerte."
      >
        {data.options.length > 0 && (
          <div>
            <div aria-hidden className="hidden grid-cols-[minmax(0,1fr)_9rem_6.5rem_6.75rem] gap-3 px-1 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:grid">
              <span>Nom</span>
              <span>Prix</span>
              <span>Disponible</span>
            </div>
            <ul className="divide-y divide-border border-y border-border">
              {data.options.map((o, i) => (
                <li
                  key={options.keys[i]}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 py-3 sm:grid-cols-[minmax(0,1fr)_9rem_6.5rem_auto]"
                >
                  <TextInput
                    label={`Nom de l'option ${i + 1}`}
                    hideLabel
                    name={`options.${i}.name`}
                    value={o.name}
                    onChange={(name) => options.update(i, { name })}
                    placeholder="ex. Algérienne"
                    autoFocus={added && i === data.options.length - 1}
                    required
                  />
                  <div className="order-3 sm:order-none">
                    <MoneyInput label={`Prix de ${o.name || `l'option ${i + 1}`}`} hideLabel name={`options.${i}.price`} value={o.price} onChange={(price) => options.update(i, { price })} />
                  </div>
                  <label className="order-4 flex h-12 items-center gap-2 text-sm font-medium text-muted-foreground sm:order-none">
                    <Switch
                      checked={o.isAvailable ?? true}
                      onCheckedChange={(isAvailable) => options.update(i, { isAvailable })}
                      aria-label={`Disponible : ${o.name || `option ${i + 1}`}`}
                    />
                    <span className="sm:sr-only">{(o.isAvailable ?? true) ? "Disponible" : "Indisponible"}</span>
                  </label>
                  <div className="order-2 flex h-12 items-center sm:order-none">
                    <IconButton label="Monter l'option" size="icon-sm" disabled={i === 0} onClick={() => options.move(i, -1)} className="text-muted-foreground">
                      <ArrowUpIcon className="size-4" />
                    </IconButton>
                    <IconButton
                      label="Descendre l'option"
                      size="icon-sm"
                      disabled={i === data.options.length - 1}
                      onClick={() => options.move(i, 1)}
                      className="text-muted-foreground"
                    >
                      <ArrowDownIcon className="size-4" />
                    </IconButton>
                    <IconButton label="Retirer l'option" size="icon-sm" onClick={() => options.remove(i)} className="text-muted-foreground hover:text-destructive">
                      <TrashIcon className="size-4" />
                    </IconButton>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        <GroupError name="options" />
        <Button
          variant="outline"
          className="w-full border-dashed"
          onClick={() => {
            setAdded(true);
            options.add(blankOption());
          }}
        >
          <PlusIcon />
          Ajouter une option
        </Button>
      </FormSection>
    </EntityForm>
  );
}
