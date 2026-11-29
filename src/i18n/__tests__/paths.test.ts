import { describe, expect, it } from "vitest";
import { localizePath, splitLocale, stripLocale } from "../paths";

describe("localizePath", () => {
  it("leaves French unprefixed and prefixes Arabic", () => {
    expect(localizePath("/cart", "fr")).toBe("/cart");
    expect(localizePath("/cart", "ar")).toBe("/ar/cart");
    expect(localizePath("/", "ar")).toBe("/ar");
    expect(localizePath("/?status=PENDING", "ar")).toBe("/ar?status=PENDING");
    expect(localizePath("/#deal-1", "ar")).toBe("/ar#deal-1");
  });

  it("re-prefixes an already localized path instead of doubling it", () => {
    expect(localizePath("/ar/orders", "ar")).toBe("/ar/orders");
    expect(localizePath("/ar/orders", "fr")).toBe("/orders");
    expect(localizePath("/fr/cart", "ar")).toBe("/ar/cart");
  });

  it("leaves external and protocol-relative links alone", () => {
    for (const href of ["https://wa.me/212600000000", "//cdn.example.com/x", "#top", "tel:0600000000"]) {
      expect(localizePath(href, "ar")).toBe(href);
    }
  });
});

describe("splitLocale", () => {
  it("splits the prefix off, keeping query and hash", () => {
    expect(splitLocale("/ar/admin/orders")).toEqual({ locale: "ar", path: "/admin/orders" });
    expect(splitLocale("/ar")).toEqual({ locale: "ar", path: "/" });
    expect(splitLocale("/ar?x=1")).toEqual({ locale: "ar", path: "/?x=1" });
    expect(splitLocale("/fr/cart")).toEqual({ locale: "fr", path: "/cart" });
  });

  it("only matches whole segments", () => {
    expect(splitLocale("/arabic")).toEqual({ locale: null, path: "/arabic" });
    expect(stripLocale("/cart")).toBe("/cart");
  });
});
