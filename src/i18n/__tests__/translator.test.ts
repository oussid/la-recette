import { describe, expect, it } from "vitest";
import { MESSAGES } from "../messages";
import { createI18n } from "../translator";

const fr = createI18n("fr", MESSAGES.fr);
const ar = createI18n("ar", MESSAGES.ar);

describe("t", () => {
  it("fills placeholders", () => {
    expect(fr.t("orders.title", { number: 1042 })).toBe("Commande n°1042");
    expect(ar.t("orders.title", { number: 1042 })).toBe("الطلب رقم 1042");
  });

  it("picks the plural form the language needs", () => {
    expect([0, 1, 2, 5].map((count) => fr.t("common.items", { count }))).toEqual(["0 article", "1 article", "2 articles", "5 articles"]);
    expect([0, 1, 2, 3, 11, 100].map((count) => ar.t("common.items", { count }))).toEqual([
      "لا منتجات",
      "منتج واحد",
      "منتجان",
      "3 منتجات",
      "11 منتجًا",
      "100 منتج",
    ]);
  });

  it("falls back to the key when a message is missing, rather than crashing", () => {
    expect((fr.t as (key: string) => string)("nope.missing")).toBe("nope.missing");
  });
});

describe("formats", () => {
  it("writes money with Western digits in both languages", () => {
    expect(fr.money(123450)).toBe("1.234,50 MAD");
    expect(ar.money(4500)).toBe("45,00 درهم");
  });

  it("writes reductions and lists", () => {
    expect(fr.discount(20)).toBe("−20 %");
    expect(ar.discount(20)).toBe("−20٪");
    expect(fr.list(["a", "b", "c"])).toBe("a, b et c");
  });

  it("says how long ago, then the date", () => {
    const now = new Date("2026-12-07T12:00:00Z").getTime();
    expect(fr.timeAgo(new Date(now - 20_000), now)).toBe("à l'instant");
    expect(fr.timeAgo(new Date(now - 5 * 60_000), now)).toBe("il y a 5 minutes");
    expect(ar.timeAgo(new Date(now - 5 * 60_000), now)).not.toMatch(/[٠-٩]/);
  });
});

describe("rich", () => {
  it("puts elements where the placeholders are", () => {
    const parts = fr.rich("checkout.sent.body", { order: "#1", send: "SEND" }) as { props: { children: unknown } }[];
    expect(parts.map((p) => p.props.children).join("")).toBe(
      "Votre commande #1 est écrite dans WhatsApp. Appuyez sur SEND pour la transmettre au restaurant.",
    );
  });
});

describe("name", () => {
  const product = { name: "Poulet", translations: { ar: { name: "دجاج" } } };
  it("says staff-entered text in the language, or the French", () => {
    expect(ar.name(product)).toBe("دجاج");
    expect(fr.name(product)).toBe("Poulet");
    expect(ar.name({ name: "Frites", translations: {} })).toBe("Frites");
  });
});
