import { describe, expect, it } from "vitest";
import { formatMAD } from "../money";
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
  minSelect: 0,
  maxSelect: 1,
  freeQuantity: 0,
  maxPerOption: 1,
  options,
  ...rules,
});
const sel = (optionId: string, quantity = 1, sectionId = "s") => ({ sectionId, optionId, quantity });

describe("sectionHint", () => {
  it("describes the selection rule", () => {
    expect(sectionHint(section())).toBe("1 au choix");
    expect(sectionHint(section({ minSelect: 2, maxSelect: 2 }))).toBe("Choisissez 2 articles");
    expect(sectionHint(section({ minSelect: 1, maxSelect: 3 }))).toBe("Choisissez entre 1 et 3 articles");
    expect(sectionHint(section({ maxSelect: 2 }))).toBe("Jusqu'à 2 articles");
  });

  it("omits a maximum that can never be reached", () => {
    expect(sectionHint(section({ maxSelect: 1000 }))).toBe("Au choix");
    expect(sectionHint(section({ maxSelect: 5, maxPerOption: 2 }))).toBe("Jusqu'à 5 articles");
  });

  it("mentions included units when only some picks are free", () => {
    expect(sectionHint(section({ minSelect: 2, maxSelect: 3, freeQuantity: 2 }))).toBe("Choisissez entre 2 et 3 articles · 2 inclus");
    expect(sectionHint(section({ minSelect: 2, maxSelect: 2, freeQuantity: 2 }))).toBe("Choisissez 2 articles");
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
  it("shows the surcharge unless it's free or always included", () => {
    expect(optionPriceLabel(section(), options[0])).toBe(`+${formatMAD(300)}`);
    expect(optionPriceLabel(section(), options[2])).toBe("");
    expect(optionPriceLabel(section({ maxSelect: 2, freeQuantity: 2 }), options[0])).toBe("");
  });
});

describe("describeSelections", () => {
  it("lists picked option names with quantities", () => {
    expect(describeSelections([section()], [sel("alg", 2), sel("bbq"), sel("ghost")])).toEqual(["2× Algérienne", "Barbecue"]);
  });
});
