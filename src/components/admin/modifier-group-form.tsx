"use client";

import { useState } from "react";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { Button, IconButton } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useI18n } from "@/i18n/client";
import type { Translations } from "@/i18n/content";
import type { ModifierKind } from "@/lib/modifier-kinds";
import { modifierGroupInput, type ModifierGroupInput } from "@/lib/validators/menu";
import { deleteModifierGroupAction, saveModifierGroupAction } from "@/server/actions/admin";
import { EntityForm, FormSection, GroupError, MoneyInput, RowTranslations, TextInput, Toggle, TranslationSections, useFormState, useListField } from "./form";

type Option = ModifierGroupInput["options"][number];
type Group = {
  id: string;
  name: string;
  includedTitle: string | null;
  paidTitle: string | null;
  translations: Translations<"name" | "includedTitle" | "paidTitle">;
  isActive: boolean;
  usedBy: number;
  options: (Option & { id: string })[];
};

const blankOption = (): Option => ({ name: "", translations: {}, price: 0, isAvailable: true, sortOrder: 0 });

export function ModifierGroupForm({ kind, group }: { kind: ModifierKind; group: Group | null }) {
  const { t, messages } = useI18n();
  const { data, set, isDirty } = useFormState<ModifierGroupInput>({
    name: group?.name ?? "",
    includedTitle: group?.includedTitle ?? null,
    paidTitle: group?.paidTitle ?? null,
    translations: group?.translations ?? {},
    kind,
    isActive: group?.isActive ?? true,
    options:
      group?.options.map(({ id, name, translations, price, isAvailable, sortOrder }) => ({ id, name, translations, price, isAvailable, sortOrder })) ??
      [blankOption()],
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
        what: t("admin.modifiers.what"),
        blockedReason: usedBy ? t("admin.modifiers.blocked", { sections: t("admin.modifiers.usedIn", { count: usedBy }) }) : null,
      }}
      aside={
        <FormSection title={t("admin.form.publication")}>
          <Toggle
            label={t("admin.form.visibleOnMenu")}
            hint={t("admin.modifiers.visibleHint")}
            checked={data.isActive ?? true}
            onChange={(v) => set("isActive", v)}
          />
        </FormSection>
      }
    >
      <FormSection title={t("admin.modifiers.group")} description={t("admin.modifiers.type", { kind: messages.admin.kinds[kind] })}>
        <TextInput
          label={t("admin.modifiers.groupName")}
          name="name"
          value={data.name}
          onChange={(v) => set("name", v)}
          required
          placeholder={t("admin.modifiers.groupNamePlaceholder")}
          hint={t("admin.modifiers.groupNameHint")}
        />
      </FormSection>
      <FormSection title={t("admin.modifiers.titles")} description={t("admin.modifiers.titlesHint")}>
        <TextInput
          label={t("admin.modifiers.includedTitle")}
          name="includedTitle"
          value={data.includedTitle}
          onChange={(v) => set("includedTitle", v)}
          placeholder={t("admin.modifiers.includedTitlePlaceholder")}
        />
        <TextInput
          label={t("admin.modifiers.paidTitle")}
          name="paidTitle"
          value={data.paidTitle}
          onChange={(v) => set("paidTitle", v)}
          placeholder={t("admin.modifiers.paidTitlePlaceholder")}
        />
      </FormSection>
      <TranslationSections
        fields={{
          name: { label: t("admin.modifiers.groupName"), source: data.name },
          includedTitle: { label: t("admin.modifiers.includedTitle"), source: data.includedTitle },
          paidTitle: { label: t("admin.modifiers.paidTitle"), source: data.paidTitle },
        }}
        value={data.translations}
        onChange={(v) => set("translations", v)}
      />

      <FormSection title={t("admin.modifiers.optionsTitle")} description={t("admin.modifiers.optionsHint")}>
        {data.options.length > 0 && (
          <div>
            <div aria-hidden className="hidden grid-cols-[minmax(0,1fr)_9rem_6.5rem_6.75rem] gap-3 px-1 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:grid">
              <span>{t("admin.modifiers.name")}</span>
              <span>{t("admin.modifiers.price")}</span>
              <span>{t("admin.modifiers.available")}</span>
            </div>
            <ul className="divide-y divide-border border-y border-border">
              {data.options.map((o, i) => (
                <li
                  key={options.keys[i]}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 py-3 sm:grid-cols-[minmax(0,1fr)_9rem_6.5rem_auto]"
                >
                  <div className="space-y-2">
                    <TextInput
                      label={t("admin.modifiers.optionName", { n: i + 1 })}
                      hideLabel
                      name={`options.${i}.name`}
                      value={o.name}
                      onChange={(name) => options.update(i, { name })}
                      placeholder={t("admin.modifiers.optionPlaceholder")}
                      autoFocus={added && i === data.options.length - 1}
                      required
                    />
                    <RowTranslations
                      field="name"
                      label={t("admin.modifiers.optionName", { n: i + 1 })}
                      hideLabel
                      source={o.name}
                      name={`options.${i}.translations`}
                      value={o.translations}
                      onChange={(translations) => options.update(i, { translations })}
                    />
                  </div>
                  <div className="order-3 sm:order-none">
                    <MoneyInput
                      label={t("admin.modifiers.optionPrice", { name: o.name || t("admin.modifiers.optionN", { n: i + 1 }) })}
                      hideLabel
                      name={`options.${i}.price`}
                      value={o.price}
                      onChange={(price) => options.update(i, { price })}
                    />
                  </div>
                  <label className="order-4 flex h-12 items-center gap-2 text-sm font-medium text-muted-foreground sm:order-none">
                    <Switch
                      checked={o.isAvailable ?? true}
                      onCheckedChange={(isAvailable) => options.update(i, { isAvailable })}
                      aria-label={t("admin.modifiers.optionAvailable", { name: o.name || t("admin.modifiers.optionN", { n: i + 1 }) })}
                    />
                    <span className="sm:sr-only">{t((o.isAvailable ?? true) ? "admin.modifiers.available" : "admin.modifiers.unavailableOne")}</span>
                  </label>
                  <div className="order-2 flex h-12 items-center sm:order-none">
                    <IconButton label={t("admin.modifiers.moveUp")} size="icon-sm" disabled={i === 0} onClick={() => options.move(i, -1)} className="text-muted-foreground">
                      <ArrowUpIcon className="size-4" />
                    </IconButton>
                    <IconButton
                      label={t("admin.modifiers.moveDown")}
                      size="icon-sm"
                      disabled={i === data.options.length - 1}
                      onClick={() => options.move(i, 1)}
                      className="text-muted-foreground"
                    >
                      <ArrowDownIcon className="size-4" />
                    </IconButton>
                    <IconButton label={t("admin.modifiers.remove")} size="icon-sm" onClick={() => options.remove(i)} className="text-muted-foreground hover:text-destructive">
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
          {t("admin.modifiers.add")}
        </Button>
      </FormSection>
    </EntityForm>
  );
}
