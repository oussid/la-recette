import { describe, expect, it } from "vitest";
import { localize } from "@/i18n/content";
import { modifierSummary } from "../order-lines";
import { sectionTitle, type GroupTitles } from "../section-title";
import { sectionInput } from "../validators/menu";
import { ar, fr } from "./i18n";

const sauces: GroupTitles = {
  name: "Sauces",
  includedTitle: "Choisissez votre sauce",
  paidTitle: "Des sauces en plus ?",
  translations: { ar: { name: "صلصات", includedTitle: "اختر صلصتك" } },
};

describe("sectionTitle", () => {
  it("takes the group's title for the section's type, with its translation", () => {
    expect(sectionTitle({ label: null, included: true }, sauces)).toEqual({
      label: "Choisissez votre sauce",
      translations: { ar: { label: "اختر صلصتك" } },
    });
    // No Arabic paid title: Arabic falls back to the French one, not to another field.
    expect(sectionTitle({ label: null, included: false }, sauces)).toEqual({ label: "Des sauces en plus ?", translations: {} });
  });

  it("lets a product's own title win, translations and all", () => {
    const own = { label: "Vos 2 sauces offertes", included: true, translations: { ar: { label: "صلصتان مجانيتان" } } };
    expect(sectionTitle(own, sauces)).toEqual({ label: own.label, translations: own.translations });
  });

  it("falls back to the group's name when it has no title for that type", () => {
    const plain = { ...sauces, includedTitle: null, paidTitle: null };
    const title = sectionTitle({ label: null, included: false }, plain);
    expect(title).toEqual({ label: "Sauces", translations: { ar: { label: "صلصات" } } });
    expect(localize(title, "ar").label).toBe("صلصات");
  });
});

describe("sectionInput", () => {
  const base = { groupId: "4b7d1c2e-8f0a-4c6b-9d3e-1a2b3c4d5e6f", minSelect: 0, maxSelect: 1 };

  it("treats an empty title as inheriting the group's, and drops its translations", () => {
    const r = sectionInput.parse({ ...base, label: "  ", translations: { ar: { label: "قديم" } } });
    expect(r.label).toBeNull();
    expect(r.translations).toEqual({});
  });

  it("keeps a product's own title with its translations", () => {
    const r = sectionInput.parse({ ...base, label: "Vos sauces", translations: { ar: { label: "صلصاتك" } } });
    expect(r).toMatchObject({ label: "Vos sauces", translations: { ar: { label: "صلصاتك" } } });
  });
});

describe("modifierSummary", () => {
  const modifiers = [
    { sectionLabel: "Choisissez votre sauce", groupName: "Sauces", optionName: "Algérienne", quantity: 1, chargedPrice: 0 },
    { sectionLabel: "Des sauces en plus ?", groupName: "Sauces", optionName: "Biggy", quantity: 2, chargedPrice: 1000 },
  ];

  it("shows customers the titles they answered", () => {
    expect(modifierSummary(modifiers, fr)).toEqual(["Choisissez votre sauce : Algérienne", "Des sauces en plus ? : Biggy ×2 (+10,00 MAD)"]);
  });

  it("falls back to the customer's title on orders saved without a group name", () => {
    expect(modifierSummary([{ ...modifiers[0]!, groupName: null }], fr, "staff")).toEqual(["Choisissez votre sauce : Algérienne"]);
  });

  it("shows staff one line per group, in their language", () => {
    expect(modifierSummary(modifiers, fr, "staff")).toEqual(["Sauces : Algérienne, Biggy ×2 (+10,00 MAD)"]);
    const translated = modifiers.map((m) => ({ ...m, translations: { ar: { groupName: "صلصات" } } }));
    expect(modifierSummary(localize(translated, "ar"), ar, "staff")).toEqual(["صلصات: Algérienne، Biggy ×2 (+10,00 درهم)"]);
  });
});
