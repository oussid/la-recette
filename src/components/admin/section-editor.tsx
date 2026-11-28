"use client";

import { useState, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, ChevronDownIcon, EyeIcon, TrashIcon } from "@/components/icons";
import { SegmentedControl } from "@/components/segmented-control";
import { Stepper } from "@/components/stepper";
import { Badge } from "@/components/ui/badge";
import { IconButton } from "@/components/ui/button";
import { MODIFIER_KIND_LABELS, type ModifierKind } from "@/lib/modifier-kinds";
import { optionPriceLabel, sectionHint } from "@/lib/selections";
import { plural } from "@/lib/text";
import { cn } from "@/lib/utils";
import type { SectionInput } from "@/lib/validators/menu";
import { GroupError, SelectInput, TextInput, useErrorsUnder } from "./form";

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
 * the title the customer reads, how many picks, and a preview of what the customer sees.
 * Collapses to a one-line summary; opens by itself when it holds an error.
 */
export function SectionEditor({
  section,
  index,
  count,
  groups,
  defaultOpen,
  onChange,
  onRemove,
  onMove,
}: {
  section: SectionInput;
  /** Position in the product's list, for error paths and the move buttons. */
  index: number;
  count: number;
  groups: SectionGroup[];
  defaultOpen: boolean;
  onChange: (patch: Partial<SectionInput>) => void;
  onRemove: () => void;
  onMove: (delta: -1 | 1) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const path = `sections.${index}`;
  const errors = useErrorsUnder(`${path}.`);
  const expanded = open || errors.length > 0;

  const group = groups.find((g) => g.id === section.groupId);
  const included = section.included ?? false;
  const maxPerOption = section.maxPerOption ?? 1;
  const available = group?.options.filter((o) => o.isAvailable) ?? [];
  const rules = { minSelect: section.minSelect, maxSelect: section.maxSelect, maxPerOption, included, options: available };
  const bodyId = `${path}-body`;

  /** Keeps the title in step with group and type, unless the admin wrote their own. */
  const retitle = (next: SectionGroup | undefined, nextIncluded: boolean) =>
    !section.label || section.label === suggestedLabel(group, included) ? { label: suggestedLabel(next, nextIncluded) } : {};

  return (
    <div className={cn("rounded-xl border bg-card", errors.length ? "border-destructive/50" : "border-border")}>
      <div className="flex items-center gap-1 py-2 pl-2 pr-2">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={bodyId}
          onClick={() => setOpen(!expanded)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-muted/60"
        >
          <ChevronDownIcon className={cn("size-4 text-muted-foreground transition-transform", !expanded && "-rotate-90")} />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="truncate font-semibold">{section.label || "Sans titre"}</span>
              <Badge variant={included ? "green" : "brand"}>{included ? "Inclus" : "Payant"}</Badge>
              {section.minSelect > 0 && <Badge>Obligatoire</Badge>}
            </span>
            <span className="block truncate text-sm text-muted-foreground">
              {group ? `${group.name} · ${sectionHint(rules)}` : "Choisissez un groupe d'options"}
            </span>
          </span>
        </button>
        <IconButton label="Monter la section" size="icon-sm" disabled={index === 0} onClick={() => onMove(-1)} className="text-muted-foreground">
          <ArrowUpIcon className="size-4" />
        </IconButton>
        <IconButton label="Descendre la section" size="icon-sm" disabled={index === count - 1} onClick={() => onMove(1)} className="text-muted-foreground">
          <ArrowDownIcon className="size-4" />
        </IconButton>
        <IconButton label="Retirer la section" size="icon-sm" onClick={onRemove} className="text-muted-foreground hover:text-destructive">
          <TrashIcon className="size-4" />
        </IconButton>
      </div>

      {expanded && (
        <div id={bodyId} className="space-y-5 border-t border-border p-4 sm:p-5">
          <SegmentedControl
            label="Type de section"
            value={included ? "included" : "paid"}
            onChange={(v) => onChange({ included: v === "included", ...retitle(group, v === "included") })}
            segments={[
              { value: "included", label: "Inclus", hint: "Sans supplément" },
              { value: "paid", label: "Payant", hint: "Au prix de chaque option" },
            ]}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectInput
              label="Groupe d'options"
              name={`${path}.groupId`}
              value={section.groupId}
              onChange={(groupId) => onChange({ groupId, ...retitle(groups.find((g) => g.id === groupId), included) })}
              options={groups.map((g) => ({ value: g.id, label: groupLabel(g) }))}
            />
            <TextInput label="Titre affiché au client" name={`${path}.label`} value={section.label} onChange={(label) => onChange({ label })} required />
          </div>

          <div>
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
            <div className="mt-2">
              <GroupError name={`${path}.minSelect`} />
            </div>
          </div>

          {group && <CustomerPreview label={section.label} rules={rules} />}
        </div>
      )}
    </div>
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
  label,
  rules,
}: {
  label: string;
  rules: Pick<SectionInput, "minSelect" | "maxSelect"> & { included: boolean; maxPerOption: number; options: SectionGroup["options"] };
}) {
  const shown = rules.options.slice(0, PREVIEW_OPTIONS);
  return (
    <div className="rounded-xl border border-dashed border-border p-4">
      <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <EyeIcon className="size-4" />
        Aperçu client
      </p>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold leading-snug">{label || "Sans titre"}</p>
          <p className="text-sm text-muted-foreground">{sectionHint(rules)}</p>
        </div>
        {rules.minSelect > 0 && <Badge>Obligatoire</Badge>}
      </div>
      {shown.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {shown.map((o) => {
            const price = optionPriceLabel(rules, o);
            return (
              <li key={o.id} className="rounded-full bg-muted px-3 py-1 text-sm">
                {o.name}
                {price && <span className="ml-1.5 tabular-nums text-muted-foreground">{price}</span>}
              </li>
            );
          })}
          {rules.options.length > shown.length && (
            <li className="px-1 py-1 text-sm text-muted-foreground">+ {plural(rules.options.length - shown.length, "autre")}</li>
          )}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">Ce groupe n&apos;a aucune option disponible.</p>
      )}
    </div>
  );
}
