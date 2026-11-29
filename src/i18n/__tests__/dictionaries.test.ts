import { describe, expect, it } from "vitest";
import { LOCALE_META, LOCALES } from "../config";
import { MESSAGES } from "../messages";

/**
 * The types already make every locale have the same keys as French; these check what types
 * can't: the same placeholders, and every plural form the language uses.
 */

type Entry = { key: string; value: unknown };

function entries(node: unknown, prefix = ""): Entry[] {
  if (typeof node !== "object" || node === null || Array.isArray(node) || "other" in node) return [{ key: prefix, value: node }];
  return Object.entries(node).flatMap(([k, v]) => entries(v, prefix ? `${prefix}.${k}` : k));
}

const placeholders = (value: unknown): string[] => {
  const texts = typeof value === "string" ? [value] : Array.isArray(value) ? value : Object.values(value as object);
  return [...new Set(texts.flatMap((t: string) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1])))].filter((p) => p !== "count").sort();
};

const source = new Map(entries(MESSAGES.fr).map((e) => [e.key, e.value]));

describe.each(LOCALES.filter((l) => l !== "fr"))("%s dictionary", (locale) => {
  const own = entries(MESSAGES[locale]);
  const categories = new Intl.PluralRules(LOCALE_META[locale].intl).resolvedOptions().pluralCategories;

  it("uses the same placeholders as French", () => {
    const mismatched = own.filter((e) => placeholders(e.value).join() !== placeholders(source.get(e.key)).join()).map((e) => e.key);
    expect(mismatched).toEqual([]);
  });

  it("gives every plural all the forms the language needs", () => {
    const incomplete = own
      .filter((e) => typeof e.value === "object" && e.value !== null && "other" in e.value)
      .filter((e) => categories.some((c) => !(c in (e.value as object))))
      .map((e) => e.key);
    expect(incomplete).toEqual([]);
  });

  it("translates everything (nothing left identical to the French, bar a few shared words)", () => {
    const SHARED = new Set(["admin.settings.preview.title", "common.listSeparator"]);
    const words = (text: string) => /[A-Za-zÀ-ÿ]{4,}/.test(text.replace(/\{\w+\}/g, ""));
    const same = own.filter((e) => typeof e.value === "string" && words(e.value) && e.value === source.get(e.key));
    expect(same.map((e) => e.key).filter((k) => !SHARED.has(k))).toEqual([]);
  });
});
