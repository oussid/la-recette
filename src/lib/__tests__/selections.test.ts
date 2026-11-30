import { describe, expect, it } from "vitest";
import { ar, fr } from "./i18n";
import type { PricingSection } from "../pricing";
import {
  describeSelections,
  isSectionFull,
  isSectionMet,
  optionControl,
  optionPriceLabel,
  sectionHint,
  setOptionQuantity,
} from "../selections";

const options = [
  { id: "alg", name: "Algérienne", price: 300, isAvailable: true },
  { id: "bbq", name: "Barbecue", price: 300, isAvailable: true },
  { id: "free", name: "Ketchup", price: 0, isAvailable: true },
];
const section = (rules: Partial<PricingSection> = {}): PricingSection => ({
  id: "s",
  label: "Sauces",
  groupName: "Sauces",
  minSelect: 0,
  maxSelect: 1,
  included: false,
  maxPerOption: 1,
  options,
  ...rules,
});
const sel = (optionId: string, quantity = 1, sectionId = "s") => ({ sectionId, optionId, quantity });

describe("sectionHint", () => {
  it("describes the selection rule", () => {
    expect(sectionHint(section(), fr)).toBe("1 au choix");
    expect(sectionHint(section({ minSelect: 2, maxSelect: 2 }), fr)).toBe("Choisissez 2 articles");
    expect(sectionHint(section({ minSelect: 1, maxSelect: 3 }), fr)).toBe("Choisissez entre 1 et 3 articles");
    expect(sectionHint(section({ maxSelect: 2 }), fr)).toBe("Jusqu'à 2 articles");
  });

  it("follows Arabic plural rules", () => {
    expect(sectionHint(section({ minSelect: 2, maxSelect: 2 }), ar)).toBe("اختر منتجين");
    expect(sectionHint(section({ minSelect: 3, maxSelect: 3 }), ar)).toBe("اختر 3 منتجات");
    expect(sectionHint(section({ minSelect: 11, maxSelect: 11 }), ar)).toBe("اختر 11 منتجًا");
  });

  it("omits a maximum that can never be reached", () => {
    expect(sectionHint(section({ maxSelect: 1000 }), fr)).toBe("Au choix");
    expect(sectionHint(section({ maxSelect: 5, maxPerOption: 2 }), fr)).toBe("Jusqu'à 5 articles");
  });

});

describe("optionControl", () => {
  it("picks radio, checkbox or stepper from the rules", () => {
    expect(optionControl(section())).toBe("radio");
    expect(optionControl(section({ maxSelect: 3 }))).toBe("checkbox");
    expect(optionControl(section({ maxSelect: 3, maxPerOption: 3 }))).toBe("stepper");
  });
});

describe("setOptionQuantity", () => {
  it("replaces the pick in a one-of-many section", () => {
    expect(setOptionQuantity([sel("alg")], section(), "bbq", 1)).toEqual([sel("bbq")]);
  });

  it("adds, updates and removes picks in a multi-pick section", () => {
    const multi = section({ maxSelect: 3, maxPerOption: 2 });
    const other = sel("x", 1, "other");
    let value = setOptionQuantity([other], multi, "alg", 1);
    value = setOptionQuantity(value, multi, "bbq", 1);
    value = setOptionQuantity(value, multi, "alg", 2);
    expect(value).toEqual([other, sel("bbq"), sel("alg", 2)]);
    expect(setOptionQuantity(value, multi, "alg", 0)).toEqual([other, sel("bbq")]);
  });
});

describe("isSectionMet / isSectionFull", () => {
  const sauces = section({ minSelect: 2, maxSelect: 2, maxPerOption: 2 });
  it("counts quantities against min and max", () => {
    expect(isSectionMet(sauces, [sel("alg")])).toBe(false);
    expect(isSectionMet(sauces, [sel("alg", 2)])).toBe(true);
    expect(isSectionFull(sauces, [sel("alg"), sel("bbq")])).toBe(true);
    expect(isSectionFull(sauces, [sel("alg", 1, "other")])).toBe(false);
  });
});

describe("optionPriceLabel", () => {
  it("shows the surcharge unless the option is free or the section included", () => {
    expect(optionPriceLabel(section(), options[0], fr)).toBe("+3,00 MAD");
    expect(optionPriceLabel(section(), options[2], fr)).toBe("");
    expect(optionPriceLabel(section({ included: true }), options[0], fr)).toBe("");
  });
});

describe("describeSelections", () => {
  it("lists picked option names with quantities", () => {
    expect(describeSelections([section()], [sel("alg", 2), sel("bbq"), sel("ghost")])).toEqual(["2× Algérienne", "Barbecue"]);
  });
});
