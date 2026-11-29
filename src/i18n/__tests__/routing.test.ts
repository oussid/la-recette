import { describe, expect, it } from "vitest";
import { negotiate, routeLocale } from "../routing";

const get = (pathname: string, extra: { cookie?: string; acceptLanguage?: string } = {}) => routeLocale({ pathname, method: "GET", ...extra });

describe("routeLocale", () => {
  it("serves unprefixed URLs as French, rewritten into the [lang] tree", () => {
    expect(get("/cart")).toEqual({ action: "serve", locale: "fr", rewrite: "/fr/cart" });
    expect(get("/")).toEqual({ action: "serve", locale: "fr", rewrite: "/fr" });
  });

  it("serves /ar as is and remembers the choice", () => {
    expect(get("/ar/cart")).toEqual({ action: "serve", locale: "ar", remember: "ar" });
    expect(get("/ar/cart", { cookie: "ar" })).toEqual({ action: "serve", locale: "ar", remember: undefined });
  });

  it("canonicalises /fr/… to the unprefixed URL, remembering French", () => {
    expect(get("/fr/cart", { cookie: "ar" })).toEqual({ action: "redirect", to: "/cart", remember: "fr" });
    expect(get("/fr")).toEqual({ action: "redirect", to: "/", remember: "fr" });
  });

  it("sends visitors who chose (or prefer) Arabic to the Arabic URL", () => {
    expect(get("/orders", { cookie: "ar" })).toEqual({ action: "redirect", to: "/ar/orders" });
    expect(get("/", { acceptLanguage: "ar-MA,ar;q=0.9,fr;q=0.8" })).toEqual({ action: "redirect", to: "/ar" });
  });

  it("lets a saved choice win over the browser's languages", () => {
    expect(get("/", { cookie: "fr", acceptLanguage: "ar" })).toMatchObject({ action: "serve", locale: "fr" });
  });

  it("never redirects a form post or a Server Action", () => {
    expect(routeLocale({ pathname: "/checkout", method: "POST", cookie: "ar" })).toMatchObject({ action: "serve", locale: "fr" });
  });
});

describe("negotiate", () => {
  it("picks the best-ranked supported language", () => {
    expect(negotiate("en-US,en;q=0.9,ar;q=0.8,fr;q=0.7")).toBe("ar");
    expect(negotiate("fr-FR,ar;q=0.5")).toBe("fr");
    expect(negotiate("en,de")).toBe("fr");
    expect(negotiate("ar;q=0")).toBe("fr");
    expect(negotiate(null)).toBe("fr");
  });
});
