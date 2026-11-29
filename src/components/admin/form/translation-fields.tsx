"use client";

import { useI18n } from "@/i18n/client";
import { CONTENT_LOCALES, LOCALE_META, type ContentLocale } from "@/i18n/config";
import { withTranslation, type Translations } from "@/i18n/content";
import { TextArea, TextInput } from "./fields";
import { FormSection } from "./form-section";

/**
 * Staff write each text in French (the source); these fields hold the other languages.
 * Empty means "show the French": the French text is the placeholder. Every language in
 * `CONTENT_LOCALES` gets its fields, so a new language needs no form changes.
 */

type Field = {
  label: string;
  /** The source-language text, shown as the placeholder. */
  source: string | null | undefined;
  multiline?: boolean;
};

type Value<F extends string> = { value: Translations<F> | undefined; onChange: (next: Translations<F>) => void };

/** A record's own texts (name, description…), a section per language. `name` is the data path, for errors. */
export function TranslationSections<F extends string>({
  fields,
  value,
  onChange,
  name = "translations",
}: Value<F> & { fields: Record<F, Field>; name?: string }) {
  const { t } = useI18n();
  return CONTENT_LOCALES.map((locale) => {
    const language = LOCALE_META[locale].label;
    return (
      <FormSection
        key={locale}
        title={t("admin.form.translation.title", { language })}
        description={t("admin.form.translation.description", { language })}
      >
        {(Object.entries(fields) as [F, Field][]).map(([field, spec]) => (
          <TranslationInput key={field} locale={locale} field={field} {...spec} value={value} onChange={onChange} name={name} />
        ))}
      </FormSection>
    );
  });
}

/**
 * One text of a row (an option's name, a section's title) in each other language, under its
 * French field. Labelled "Nom (العربية)"; `hideLabel` keeps it for screen readers only.
 */
export function RowTranslations<F extends string>({
  field,
  label,
  source,
  value,
  onChange,
  name,
  hideLabel,
}: Value<F> & Field & { field: F; name: string; hideLabel?: boolean }) {
  const { t } = useI18n();
  return CONTENT_LOCALES.map((locale) => (
    <TranslationInput
      key={locale}
      locale={locale}
      field={field}
      label={t("admin.form.translation.field", { field: label, language: LOCALE_META[locale].label })}
      source={source}
      value={value}
      onChange={onChange}
      name={name}
      hideLabel={hideLabel}
    />
  ));
}

function TranslationInput<F extends string>({
  locale,
  field,
  label,
  source,
  multiline,
  value,
  onChange,
  name,
  hideLabel,
}: Value<F> & Field & { locale: ContentLocale; field: F; name: string; hideLabel?: boolean }) {
  const props = {
    label,
    hideLabel,
    name: `${name}.${locale}.${field}`,
    value: value?.[locale]?.[field] ?? "",
    onChange: (text: string) => onChange(withTranslation(value, locale, field, text)),
    placeholder: source || undefined,
    lang: locale,
    dir: LOCALE_META[locale].dir,
  };
  return multiline ? <TextArea {...props} /> : <TextInput {...props} />;
}
