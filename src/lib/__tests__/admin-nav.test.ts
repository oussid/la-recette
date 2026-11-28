import { describe, expect, it } from "vitest";
import { activeSection, isDetailPath } from "../admin-nav";

describe("activeSection", () => {
  it("matches a section's list and everything under it", () => {
    expect(activeSection("/admin/orders")?.id).toBe("orders");
    expect(activeSection("/admin/products/new")?.id).toBe("products");
    expect(activeSection("/admin/modifiers/extra/123")?.id).toBe("modifiers");
  });

  it("does not match on a shared prefix alone", () => {
    expect(activeSection("/admin/ordersx")).toBeUndefined();
    expect(activeSection("/admin")).toBeUndefined();
  });
});

describe("isDetailPath", () => {
  it("is false on list pages", () => {
    expect(isDetailPath("/admin/orders")).toBe(false);
    expect(isDetailPath("/admin/modifiers/sauce")).toBe(false);
  });

  it("is true on record pages", () => {
    expect(isDetailPath("/admin/orders/abc")).toBe(true);
    expect(isDetailPath("/admin/products/new")).toBe(true);
    expect(isDetailPath("/admin/modifiers/sauce/new")).toBe(true);
  });
});
