import { CONTENT_LOCALES, SOURCE_LOCALE, type ContentLocale, type Locale } from "./config";

/**
 * Staff-entered text in other languages, stored next to the source-language columns:
 * `{ ar: { name: "برغر", description: "…" } }`. Missing or empty entries fall back to the source.
 */
export type Translations<F extends string = string> = { [L in ContentLocale]?: { [K in F]?: string } };

type Translatable = { translations?: Translations | null };

/** `entity[field]` in `locale`, falling back to the source-language value. */
export function translated<T extends Translatable>(entity: T, field: Extract<keyof T, string>, locale: Locale): string {
  const source = entity[field];
  if (locale === SOURCE_LOCALE) return String(source ?? "");
  return (entity.translations?.[locale] as Record<string, string | undefined> | undefined)?.[field] || String(source ?? "");
}

/** `T` as `localize` returns it: the same shape, minus every `translations` key. */
export type Localized<T> = T extends Date
  ? T
  : T extends readonly (infer U)[]
    ? Localized<U>[]
    : T extends object
      ? { [K in keyof T as K extends "translations" ? never : K]: Localized<T[K]> }
      : T;

const isPlainObject = (v: unknown): v is Record<string, unknown> => {
  if (typeof v !== "object" || v === null) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
};

/**
 * Deep copy of `value` in `locale`: on every object that carries `translations`, each field
 * that has a non-empty translation takes it, and `translations` is dropped. One walk serves the
 * menu, deals, carts, orders and settings, however they nest.
 */
export function localize<T>(value: T, locale: Locale): Localized<T> {
  if (Array.isArray(value)) return value.map((v) => localize(v, locale)) as Localized<T>;
  if (!isPlainObject(value)) return value as Localized<T>;

  const { translations, ...rest } = value as Record<string, unknown> & Translatable;
  const out: Record<string, unknown> = {};
  for (const [key, v] of Object.entries(rest)) out[key] = localize(v, locale);
  if (translations && locale !== SOURCE_LOCALE) {
    for (const [key, text] of Object.entries(translations[locale] ?? {})) {
      if (key in out && typeof text === "string" && text.trim()) out[key] = text;
    }
  }
  return out as Localized<T>;
}

/** `translations` with `locale.field` set to `value`; an empty value removes the entry. */
export function withTranslation<F extends string>(
  translations: Translations<F> | null | undefined,
  locale: ContentLocale,
  field: F,
  value: string,
): Translations<F> {
  const { [field]: _, ...others } = (translations?.[locale] ?? {}) as Record<F, string | undefined>;
  const fields = value ? { ...others, [field]: value } : others;
  const { [locale]: __, ...otherLocales } = translations ?? {};
  return (Object.keys(fields).length ? { ...otherLocales, [locale]: fields } : otherLocales) as Translations<F>;
}

/**
 * Translations gathered from several entities under new field names, for a snapshot:
 * a saved modifier keeps its section's `label` as `sectionLabel` and its option's `name` as
 * `optionName`. Undefined when nothing is translated.
 */
export function snapshotTranslations<F extends string>(
  fields: Record<F, { from: Translatable; field: string }>,
): Translations<F> | undefined {
  const out: Translations<F> = {};
  for (const locale of CONTENT_LOCALES) {
    const entries = Object.entries<{ from: Translatable; field: string }>(fields).flatMap(([as, { from, field }]) => {
      const text = (from.translations?.[locale] as Record<string, string | undefined> | undefined)?.[field];
      return text ? [[as, text]] : [];
    });
    if (entries.length) out[locale] = Object.fromEntries(entries) as { [K in F]?: string };
  }
  return Object.keys(out).length ? out : undefined;
}
