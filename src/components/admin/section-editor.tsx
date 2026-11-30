"use client";

import { useState, type ReactNode } from "react";
import { ArrowDownIcon, ArrowUpIcon, ChevronDownIcon, EyeIcon, TrashIcon } from "@/components/icons";
import { SegmentedControl } from "@/components/segmented-control";
import { Stepper } from "@/components/stepper";
import { Badge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import type { Translations } from "@/i18n/content";
import type { I18n } from "@/i18n/translator";
import type { ModifierKind } from "@/lib/modifier-kinds";
import { optionPriceLabel, sectionHint } from "@/lib/selections";
import { cn } from "@/lib/utils";
import type { SectionInput } from "@/lib/validators/menu";
import { GroupError, RowTranslations, SelectInput, TextInput, useErrorsUnder } from "./form";

/** A group as the editor offers it: names in the source language, with their translations for display. */
export type SectionGroup = {
  id: string;
  name: string;
  translations?: Translations<"name">;
  kind: ModifierKind;
  options: { id: string; name: string; translations?: Translations<"name">; price: number; isAvailable: boolean }[];
};

/** Most picks a section can allow, and most units of one option (as the validators allow). */
const MAX_SELECT = 50;
const MAX_PER_OPTION = 10;
/** Options listed in the preview before "+ n autres". */
const PREVIEW_OPTIONS = 4;

/** "Sauces", or "Fromages · Suppléments" when the name doesn't already say what kind of group it is. */
const groupLabel = (g: SectionGroup, i18n: I18n) => {
  const name = i18n.name(g);
  const kind = i18n.messages.admin.kinds[g.kind];
  return name.toLowerCase() === kind.toLowerCase() ? name : `${name} · ${kind}`;
};

/**
 * The title a section gets until the admin writes their own: "Sauces", or "Sauces en plus"
 * for paid sauces and extras. Plain options ("Gratiné", "Cuisson") keep their name: "en plus"
 * reads wrong there, as it does on a name that already says it ("Suppléments").
 * It becomes the section's source text, so it's written in the source language (French),
 * whatever language the admin works in; its translations are typed beside it.
 */
export const suggestedLabel = (group: SectionGroup | undefined, included: boolean) => {
  if (!group) return "";
  const extra = !included && group.kind !== "option" && !/en plus|suppl[ée]ment/i.test(group.name);
  return extra ? `${group.name} en plus` : group.name;
};

/** A fresh section on `group`: included, optional, one pick. */
export const newSection = (group: SectionGroup, sortOrder: number): SectionInput => ({
  groupId: group.id,
  label: suggestedLabel(group, true),
  translations: {},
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
  const i18n = useI18n();
  const { t } = i18n;
  const [open, setOpen] = useState(defaultOpen);
  const path = `sections.${index}`;
  const errors = useErrorsUnder(`${path}.`);
  const expanded = open || errors.length > 0;

  const group = groups.find((g) => g.id === section.groupId);
  const included = section.included ?? false;
  const maxPerOption = section.maxPerOption ?? 1;
  const available = group?.options.filter((o) => o.isAvailable) ?? [];
  /** Most picks that mean anything: every available option, each as many times as allowed. */
  const ceiling = Math.min(MAX_SELECT, available.length * maxPerOption);
  const unlimited = ceiling > 0 && section.maxSelect >= ceiling;
  const rules = { minSelect: section.minSelect, maxSelect: section.maxSelect, maxPerOption, included, options: available };
  const bodyId = `${path}-body`;

  /** Keeps the title in step with group and type, unless the admin wrote their own. */
  const retitle = (next: SectionGroup | undefined, nextIncluded: boolean) =>
    !section.label || section.label === suggestedLabel(group, included) ? { label: suggestedLabel(next, nextIncluded) } : {};

  return (
    <div className={cn("rounded-xl border bg-card", errors.length ? "border-destructive/50" : "border-border")}>
      <div className="flex items-center gap-1 p-2">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={bodyId}
          onClick={() => setOpen(!expanded)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 text-start transition-colors hover:bg-muted/60"
        >
          <ChevronDownIcon className={cn("size-4 text-muted-foreground transition-transform", !expanded && "-rotate-90 rtl:rotate-90")} />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="truncate font-semibold">{i18n.name(section, "label") || t("admin.sections.untitled")}</span>
              <Badge variant={included ? "green" : "brand"}>{t(included ? "admin.sections.included" : "admin.sections.paid")}</Badge>
              {section.minSelect > 0 && <Badge>{t("common.required")}</Badge>}
            </span>
            <span className="block truncate text-sm text-muted-foreground">
              {group ? `${i18n.name(group)} · ${sectionHint(rules, i18n)}` : t("admin.sections.pickGroup")}
            </span>
          </span>
        </button>
        <IconButton label={t("admin.sections.moveUp")} size="icon-sm" disabled={index === 0} onClick={() => onMove(-1)} className="text-muted-foreground">
          <ArrowUpIcon className="size-4" />
        </IconButton>
        <IconButton
          label={t("admin.sections.moveDown")}
          size="icon-sm"
          disabled={index === count - 1}
          onClick={() => onMove(1)}
          className="text-muted-foreground"
        >
          <ArrowDownIcon className="size-4" />
        </IconButton>
        <IconButton label={t("admin.sections.remove")} size="icon-sm" onClick={onRemove} className="text-muted-foreground hover:text-destructive">
          <TrashIcon className="size-4" />
        </IconButton>
      </div>

      {expanded && (
        <div id={bodyId} className="space-y-5 border-t border-border p-4 sm:p-5">
          <SegmentedControl
            label={t("admin.sections.type")}
            value={included ? "included" : "paid"}
            onChange={(v) => onChange({ included: v === "included", ...retitle(group, v === "included") })}
            segments={[
              { value: "included", label: t("admin.sections.included"), hint: t("admin.sections.includedHint") },
              { value: "paid", label: t("admin.sections.paid"), hint: t("admin.sections.paidHint") },
            ]}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <SelectInput
              label={t("admin.sections.group")}
              name={`${path}.groupId`}
              value={section.groupId}
              onChange={(groupId) => onChange({ groupId, ...retitle(groups.find((g) => g.id === groupId), included) })}
              options={groups.map((g) => ({ value: g.id, label: groupLabel(g, i18n) }))}
            />
            <div className="space-y-3">
              <TextInput label={t("admin.sections.label")} name={`${path}.label`} value={section.label} onChange={(label) => onChange({ label })} required />
              <RowTranslations
                field="label"
                label={t("admin.sections.label")}
                source={section.label}
                name={`${path}.translations`}
                value={section.translations}
                onChange={(translations) => onChange({ translations })}
              />
            </div>
          </div>

          <div>
            <div className="divide-y divide-border rounded-xl bg-muted px-4">
              <RuleRow label={t("admin.sections.min")} hint={t("admin.sections.minHint")}>
                <Stepper
                  value={section.minSelect}
                  min={0}
                  max={section.maxSelect}
                  removable={false}
                  onChange={(minSelect) => onChange({ minSelect })}
                  label={t("admin.sections.minLabel")}
                />
              </RuleRow>
              <RuleRow label={t("admin.sections.max")} hint={unlimited ? t("admin.sections.maxAllHint") : undefined}>
                {ceiling > section.maxSelect && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ms-auto px-3 text-muted-foreground"
                    onClick={() => onChange({ maxSelect: ceiling, maxPerOption: Math.min(maxPerOption, ceiling) })}
                  >
                    {t("admin.sections.maxAll", { count: ceiling })}
                  </Button>
                )}
                <Stepper
                  value={section.maxSelect}
                  min={Math.max(1, section.minSelect)}
                  max={MAX_SELECT}
                  onChange={(maxSelect) => onChange({ maxSelect, maxPerOption: Math.min(maxPerOption, maxSelect) })}
                  label={t("admin.sections.maxLabel")}
                />
              </RuleRow>
              <RuleRow label={t("admin.sections.perOption")} hint={t("admin.sections.perOptionHint")}>
                <Stepper
                  value={maxPerOption}
                  min={1}
                  max={Math.min(MAX_PER_OPTION, section.maxSelect)}
                  // A section left open to every option stays so as each option may be taken more times.
                  onChange={(v) => onChange(unlimited ? { maxPerOption: v, maxSelect: Math.max(section.maxSelect, Math.min(MAX_SELECT, available.length * v)) } : { maxPerOption: v })}
                  label={t("admin.sections.perOptionLabel")}
                />
              </RuleRow>
            </div>
            <div className="mt-2">
              <GroupError name={`${path}.minSelect`} />
            </div>
          </div>

          {group && <CustomerPreview label={i18n.name(section, "label")} rules={rules} />}
        </div>
      )}
    </div>
  );
}

/** A rule: its name and an optional hint at the start, its control at the end. */
function RuleRow({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-4 py-3">
      <div className="me-auto min-w-0">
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
  const i18n = useI18n();
  const { t } = i18n;
  const shown = rules.options.slice(0, PREVIEW_OPTIONS);
  return (
    <div className="rounded-xl border border-dashed border-border p-4">
      <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <EyeIcon className="size-4" />
        {t("admin.sections.preview")}
      </p>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-bold leading-snug">{label || t("admin.sections.untitled")}</p>
          <p className="text-sm text-muted-foreground">{sectionHint(rules, i18n)}</p>
        </div>
        {rules.minSelect > 0 && <Badge>{t("common.required")}</Badge>}
      </div>
      {shown.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {shown.map((o) => {
            const price = optionPriceLabel(rules, o, i18n);
            return (
              <li key={o.id} className="rounded-full bg-muted px-3 py-1 text-sm">
                {i18n.name(o)}
                {price && <span className="ms-1.5 tabular-nums text-muted-foreground">{price}</span>}
              </li>
            );
          })}
          {rules.options.length > shown.length && (
            <li className="px-1 py-1 text-sm text-muted-foreground">{t("admin.sections.others", { count: rules.options.length - shown.length })}</li>
          )}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">{t("admin.sections.noOptions")}</p>
      )}
    </div>
  );
}
