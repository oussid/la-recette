import { describe, expect, it } from "vitest";
import { localize, snapshotTranslations, withTranslation } from "../content";

describe("localize", () => {
  const menu = {
    categories: [
      {
        name: "Boissons",
        description: "Fraîches",
        translations: { ar: { name: "مشروبات", description: "" } },
        products: [{ name: "Eau", translations: {}, createdAt: new Date(0) }],
      },
    ],
  };

  it("swaps every translated field, at any depth, and drops the translations", () => {
    const ar = localize(menu, "ar");
    expect(ar.categories[0]).toEqual({
      name: "مشروبات",
      description: "Fraîches", // empty translation: falls back
      products: [{ name: "Eau", createdAt: new Date(0) }],
    });
    expect(ar.categories[0].products[0].createdAt).toBeInstanceOf(Date);
  });

  it("keeps the source text in the source language", () => {
    expect(localize(menu, "fr").categories[0].name).toBe("Boissons");
  });

  it("ignores translations of fields the object doesn't have", () => {
    expect(localize({ name: "A", translations: { ar: { label: "ب" } } }, "ar")).toEqual({ name: "A" });
  });
});

describe("withTranslation", () => {
  it("sets a field, and removes it (and its empty locale) when cleared", () => {
    const set = withTranslation<"name" | "description">({}, "ar", "name", "برغر");
    expect(set).toEqual({ ar: { name: "برغر" } });
    expect(withTranslation(set, "ar", "description", "لذيذ")).toEqual({ ar: { name: "برغر", description: "لذيذ" } });
    expect(withTranslation(set, "ar", "name", "")).toEqual({});
  });
});

describe("snapshotTranslations", () => {
  it("gathers fields from several entities under new names", () => {
    const section = { translations: { ar: { label: "الصلصات" } } };
    const option = { translations: { ar: { name: "حارة" } } };
    expect(
      snapshotTranslations({ sectionLabel: { from: section, field: "label" }, optionName: { from: option, field: "name" } }),
    ).toEqual({ ar: { sectionLabel: "الصلصات", optionName: "حارة" } });
    expect(snapshotTranslations({ name: { from: {}, field: "name" } })).toBeUndefined();
  });
});
