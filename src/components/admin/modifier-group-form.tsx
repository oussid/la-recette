"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { ModifierKind } from "@/lib/modifier-kinds";
import type { ModifierGroupInput } from "@/lib/validators/menu";
import { deleteModifierGroupAction, saveModifierGroupAction } from "@/server/actions/admin";
import { EntityForm, MoneyInput, NumberInput, TextInput, Toggle, useFormState } from "./form-kit";

type Option = ModifierGroupInput["options"][number];
type Group = { id: string; name: string; sortOrder: number; isActive: boolean; options: (Option & { id: string })[] };

export function ModifierGroupForm({ kind, group }: { kind: ModifierKind; group: Group | null }) {
  const [data, set] = useFormState<ModifierGroupInput>({
    name: group?.name ?? "",
    kind,
    sortOrder: group?.sortOrder ?? 0,
    isActive: group?.isActive ?? true,
    options: group?.options.map(({ id, name, price, isAvailable, sortOrder }) => ({ id, name, price, isAvailable, sortOrder })) ?? [
      { name: "", price: 0, isAvailable: true, sortOrder: 0 },
    ],
  });
  const setOption = (i: number, patch: Partial<Option>) =>
    set("options", data.options.map((o, j) => (j === i ? { ...o, ...patch } : o)));

  return (
    <EntityForm id={group?.id} data={data} save={saveModifierGroupAction} remove={deleteModifierGroupAction} listHref={`/admin/modifiers/${kind}`}>
      <TextInput label="Nom du groupe" value={data.name} onChange={(v) => set("name", v)} required placeholder="ex. Sauces, Gratiné" />
      <NumberInput label="Ordre d'affichage" value={data.sortOrder ?? 0} onChange={(v) => set("sortOrder", v)} />
      <Toggle label="Actif" checked={data.isActive ?? true} onChange={(v) => set("isActive", v)} />
      <h2>Options</h2>
      {data.options.map((o, i) => (
        <Card key={o.id ?? `new-${i}`}>
          <CardContent className="space-y-4">
            <TextInput label="Nom" value={o.name} onChange={(v) => setOption(i, { name: v })} required />
            <MoneyInput label="Prix" value={o.price} onChange={(v) => setOption(i, { price: v })} />
            <Toggle label="Disponible" checked={o.isAvailable ?? true} onChange={(v) => setOption(i, { isAvailable: v })} />
            <Button variant="destructive" size="sm" onClick={() => set("options", data.options.filter((_, j) => j !== i))}>Retirer l&apos;option</Button>
          </CardContent>
        </Card>
      ))}
      <Button variant="secondary" onClick={() => set("options", [...data.options, { name: "", price: 0, isAvailable: true, sortOrder: data.options.length }])}>
        Ajouter une option
      </Button>
    </EntityForm>
  );
}
