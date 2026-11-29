import { Fragment, createElement, type ReactNode } from "react";
import { LOCALE_META, type Direction, type Locale } from "./config";
import { translated, type Translations } from "./content";
import type { MessageKey, Messages, MessageValues, Plural } from "./messages/types";

export type Translate = <K extends MessageKey>(key: K, ...values: MessageValues<K>) => string;

/** Everything that speaks the user's language, the same on the server and in the browser. */
export type I18n = {
  locale: Locale;
  dir: Direction;
  messages: Messages;
  t: Translate;
  /** Like `t`, with elements as values: `rich("checkout.sent.body", { send: <strong>…</strong> })`. */
  rich: <K extends MessageKey>(key: K, values: Record<string, ReactNode>) => ReactNode;
  /** Integer centimes → "45,00 MAD" / "45,00 درهم". */
  money: (centimes: number) => string;
  /** 20 → "−20 %". */
  discount: (percent: number) => string;
  /** "18:30" (Morocco time of day) → "18h30" / "18:30". */
  time: (hhmm: string) => string;
  dateTime: (date: Date) => string;
  /** "3 déc." */
  shortDate: (date: Date) => string;
  /** "il y a 5 minutes", falling back to the date after a day. */
  timeAgo: (date: Date, now?: number) => string;
  /** ["a", "b", "c"] → "a, b et c". */
  list: (items: string[]) => string;
  /** A staff-entered field (`name` by default) in this locale, falling back to the source language. */
  name: <T extends { translations?: Translations | null }>(entity: T, field?: Extract<keyof T, string>) => string;
};

const TIME_ZONE = "Africa/Casablanca";

/** Intl objects are costly to build: one set per locale for the whole process. */
const formatters = new Map<Locale, ReturnType<typeof buildFormatters>>();
function buildFormatters(locale: Locale) {
  // Western digits in every locale (Moroccan Arabic writes 45,00, not ٤٥٫٠٠).
  const tag = `${LOCALE_META[locale].intl}-u-nu-latn`;
  return {
    plural: new Intl.PluralRules(tag),
    amount: new Intl.NumberFormat(tag, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    dateTime: new Intl.DateTimeFormat(tag, { dateStyle: "short", timeStyle: "short", timeZone: TIME_ZONE }),
    shortDate: new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", timeZone: TIME_ZONE }),
    relative: new Intl.RelativeTimeFormat(tag, { numeric: "auto" }),
    list: new Intl.ListFormat(tag, { type: "conjunction" }),
  };
}
const formattersFor = (locale: Locale) => {
  let f = formatters.get(locale);
  if (!f) formatters.set(locale, (f = buildFormatters(locale)));
  return f;
};

const isPlural = (v: unknown): v is Plural => typeof v === "object" && v !== null && "other" in v;

function lookup(messages: Messages, key: string): unknown {
  return key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], messages);
}

/** Whether `text` is one of the dictionary's keys (validation messages are written as keys). */
export const isMessageKey = (messages: Messages, text: string): text is MessageKey => {
  const v = lookup(messages, text);
  return typeof v === "string" || isPlural(v);
};

export function createI18n(locale: Locale, messages: Messages): I18n {
  const f = formattersFor(locale);

  const t = ((key: string, values?: Record<string, string | number>) => {
    const entry = lookup(messages, key);
    const template = typeof entry === "string" ? entry : isPlural(entry) ? (entry[f.plural.select(Number(values?.count))] ?? entry.other) : null;
    if (template === null) {
      if (process.env.NODE_ENV !== "production") console.warn(`[i18n] missing "${key}" (${locale})`);
      return key;
    }
    return template.replace(/\{(\w+)\}/g, (match, name: string) => (values?.[name] !== undefined ? String(values[name]) : match));
  }) as Translate;

  const rich = (key: MessageKey, values: Record<string, ReactNode>) => {
    const template = (t as (key: string) => string)(key);
    // Split on placeholders, keeping them: "a {x} b" → ["a ", "x", " b"]; odd indexes are names.
    return template.split(/\{(\w+)\}/g).map((part, i) => createElement(Fragment, { key: i }, i % 2 ? (values[part] ?? `{${part}}`) : part));
  };

  const timeAgo = (date: Date, now = Date.now()) => {
    const minutes = Math.round((now - date.getTime()) / 60_000);
    if (minutes < 1) return t("common.justNow");
    if (minutes < 60) return f.relative.format(-minutes, "minute");
    if (minutes < 24 * 60) return f.relative.format(-Math.floor(minutes / 60), "hour");
    return f.dateTime.format(date);
  };

  return {
    locale,
    dir: LOCALE_META[locale].dir,
    messages,
    t,
    rich,
    money: (centimes) => t("common.money", { amount: f.amount.format(centimes / 100) }),
    discount: (percent) => t("common.discount", { percent }),
    time: (hhmm) => {
      const [h, m] = hhmm.split(":");
      return m === "00" ? t("common.hour", { h: Number(h) }) : t("common.hourMinute", { h: Number(h), m });
    },
    dateTime: (date) => f.dateTime.format(date),
    shortDate: (date) => f.shortDate.format(date),
    timeAgo,
    list: (items) => f.list.format(items),
    name: (entity, field = "name" as never) => translated(entity, field, locale),
  };
}


