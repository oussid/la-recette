import { describe, expect, it } from "vitest";
import { normalizeSearch } from "../text";

describe("normalizeSearch", () => {
  it("normalizes accents, case and outer spaces", () => {
    expect(normalizeSearch("  Crème Brûlée ")).toBe("creme brulee");
  });

  it("folds Arabic harakat, tatweel and letter variants", () => {
    expect(normalizeSearch("الدَّجاجـة المشويّة")).toBe(normalizeSearch("الدجاجه المشويه"));
    expect(normalizeSearch("أرز إضافي آخر")).toBe("ارز اضافي اخر");
    expect(normalizeSearch("حلوى")).toBe("حلوي");
  });
});
