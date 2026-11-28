"use client";

import type { ReactNode } from "react";
import { EyeIcon, TrashIcon } from "@/components/icons";
import { SegmentedControl } from "@/components/segmented-control";
import { Stepper } from "@/components/stepper";
import { Badge } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MODIFIER_KIND_LABELS, type ModifierKind } from "@/lib/modifier-kinds";
import { optionPriceLabel, sectionHint } from "@/lib/selections";
import { plural } from "@/lib/text";
import type { SectionInput } from "@/lib/validators/menu";
import { SelectInput, TextInput } from "./form-kit";

export type SectionGroup = {
  id: string;
  name: string;
  kind: ModifierKind;
  options: { id: string; name: string; price: number; isAvailable: boolean }[];
};

/** Most picks a section can allow, and most units of one option (as the validators allow). */
const MAX_SELECT = 50;
const MAX_PER_OPTION = 10;
/** Options listed in the preview before "+ n autres". */
const PREVIEW_OPTIONS = 4;

/** "Sauces", or "Fromages · Suppléments" when the name doesn't already say what kind of group it is. */
const groupLabel = (g: SectionGroup) => {
  const kind = MODIFIER_KIND_LABELS[g.kind];
  return g.name.toLowerCase() === kind.toLowerCase() ? g.name : `${g.name} · ${kind}`;
};

/** The title a section gets until the admin writes their own: "Sauces" or "Sauces en plus". */
export const suggestedLabel = (group: SectionGroup | undefined, included: boolean) =>
  group ? (included ? group.name : `${group.name} en plus`) : "";

/** A fresh section on `group`: included, optional, one pick. */
export const newSection = (group: SectionGroup, sortOrder: number): SectionInput => ({
  groupId: group.id,
  label: suggestedLabel(group, true),
  included: true,
  minSelect: 0,
  maxSelect: 1,
  maxPerOption: 1,
  sortOrder,
});

/**
 * One way a product offers a group of options: included (free) or paid, which group,
 * the title the customer reads, how many picks — and a preview of what the customer sees.
 */
export function SectionEditor({
  section,
  groups,
  onChange,
  onRemove,
}: {
  section: SectionInput;
  groups: SectionGroup[];
  onChange: (patch: Partial<SectionInput>) => void;
  onRemove: () => void;
}) {
  const group = groups.find((g) => g.id === section.groupId);
  const included = section.included ?? false;
  const maxPerOption = section.maxPerOption ?? 1;

  /** Keeps the title in step with group and type, unless the admin wrote their own. */
  const retitle = (next: SectionGroup | undefined, nextIncluded: boolean) =>
    !section.label || section.label === suggestedLabel(group, included) ? { label: suggestedLabel(next, nextIncluded) } : {};

  return (
    <Card>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-2">
          <SegmentedControl
            label="Type de section"
            className="flex-1"
            value={included ? "included" : "paid"}
            onChange={(v) => onChange({ included: v === "included", ...retitle(group, v === "included") })}
            segments={[
              { value: "included", label: "Inclus", hint: "Sans supplément" },
              { value: "paid", label: "Payant", hint: "Avec supplément" },
            ]}
          />
          <IconButton label="Retirer la section" onClick={onRemove} className="text-muted-foreground hover:text-destructive">
            <TrashIcon />
          </IconButton>
        </div>

        <SelectInput
          label="Groupe d'options"
          value={section.groupId}
          onChange={(groupId) => onChange({ groupId, ...retitle(groups.find((g) => g.id === groupId), included) })}
          options={groups.map((g) => ({ value: g.id, label: groupLabel(g) }))}
        />
        <TextInput label="Titre affiché au client" value={section.label} onChange={(label) => onChange({ label })} required />

        <div className="divide-y divide-border rounded-xl bg-muted px-4">
          <RuleRow label="Choix minimum" hint="0 = facultatif">
            <Stepper value={section.minSelect} min={0} max={section.maxSelect} removable={false} onChange={(minSelect) => onChange({ minSelect })} label="le minimum" />
          </RuleRow>
          <RuleRow label="Choix maximum">
            <Stepper
              value={section.maxSelect}
              min={Math.max(1, section.minSelect)}
              max={MAX_SELECT}
              onChange={(maxSelect) => onChange({ maxSelect, maxPerOption: Math.min(maxPerOption, maxSelect) })}
              label="le maximum"
            />
          </RuleRow>
          <RuleRow label="Même option jusqu'à" hint="ex. 2 pour un double bacon">
            <Stepper
              value={maxPerOption}
              min={1}
              max={Math.min(MAX_PER_OPTION, section.maxSelect)}
              onChange={(v) => onChange({ maxPerOption: v })}
              label="le nombre par option"
            />
          </RuleRow>
        </div>

        {group && <CustomerPreview section={{ ...section, included, maxPerOption, options: group.options }} />}
      </CardContent>
    </Card>
  );
}

/** A rule: its name and an optional hint on the left, its control on the right. */
function RuleRow({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{label}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

/** How the section reads on the product page: title, rule line, and the options with their prices. */
function CustomerPreview({
  section,
}: {
  section: Pick<SectionInput, "label" | "minSelect" | "maxSelect"> & {
    included: boolean;
    maxPerOption: number;
    options: SectionGroup["options"];
  };
}) {
  const options = section.options.filter((o) => o.isAvailable);
  const shown = options.slice(0, PREVIEW_OPTIONS);
  return (
    <div className="rounded-xl border border-dashed border-border p-4">
      <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <EyeIcon className="size-4" />
        Aperçu client
      </p>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold leading-snug">{section.label || "Sans titre"}</p>
          <p className="text-sm text-muted-foreground">{sectionHint(section)}</p>
        </div>
        {section.minSelect > 0 && <Badge>Obligatoire</Badge>}
      </div>
      {shown.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {shown.map((o) => {
            const price = optionPriceLabel(section, o);
            return (
              <li key={o.id} className="rounded-full bg-muted px-3 py-1 text-sm">
                {o.name}
                {price && <span className="ml-1.5 tabular-nums text-muted-foreground">{price}</span>}
              </li>
            );
          })}
          {options.length > shown.length && (
            <li className="px-1 py-1 text-sm text-muted-foreground">+ {plural(options.length - shown.length, "autre")}</li>
          )}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">Ce groupe n&apos;a aucune option disponible.</p>
      )}
    </div>
  );
}
