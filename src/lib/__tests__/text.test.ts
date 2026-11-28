import { describe, expect, it } from "vitest";
import { cx, normalizeSearch, plural } from "../text";

describe("text helpers", () => {
  it("normalizes accents, case and outer spaces", () => {
    expect(normalizeSearch("  Crème Brûlée ")).toBe("creme brulee");
  });

  it("uses French plural rules (0 and 1 are singular)", () => {
    expect([0, 1, 2].map((n) => plural(n, "article"))).toEqual(["0 article", "1 article", "2 articles"]);
  });

  it("joins only truthy class names", () => {
    expect(cx("a", false, null, undefined, "b")).toBe("a b");
  });
});
