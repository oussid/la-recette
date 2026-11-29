import "server-only";
import { inArray } from "drizzle-orm";
import type { I18n } from "@/i18n/translator";
import { isDealLive } from "@/lib/menu";
import { nameTranslations, priceDeal, priceProduct, type PricedLine } from "@/lib/pricing";
import type { cartInput } from "@/lib/validators/cart";
import { deal } from "@/server/db/schema";
import type { z } from "zod";
import { loadDeals, loadProductsByIds } from "./menu";

type CartLines = z.output<typeof cartInput>;

export type { PricedLine };

export type CartQuote = {
  lines: ({ ok: true; line: PricedLine } | { ok: false; error: string })[];
  subtotal: number;
  valid: boolean;
};

/**
 * Authoritative pricing: everything is re-read from the DB, nothing trusted from the client.
 * Lines carry source-language names with their translations (the order snapshot); errors are
 * in `i18n`'s language. Localize the quote before showing it.
 */
export async function quoteCart(lines: CartLines, i18n: I18n): Promise<CartQuote> {
  const productIds = new Set<string>();
  const dealIds = new Set<string>();
  for (const l of lines) {
    if (l.type === "product") productIds.add(l.productId);
    else {
      dealIds.add(l.dealId);
      l.choices.forEach((c) => productIds.add(c.productId));
    }
  }

  const [products, deals] = await Promise.all([
    loadProductsByIds([...productIds]),
    dealIds.size ? loadDeals(inArray(deal.id, [...dealIds])) : Promise.resolve([]),
  ]);
  const dealsById = new Map(deals.filter((d) => isDealLive(d)).map((d) => [d.id, d]));

  const priced: CartQuote["lines"] = lines.map((l) => {
    if (l.type === "product") {
      const p = products.get(l.productId);
      if (!p) return { ok: false, error: i18n.t("pricing.itemGone") };
      const r = priceProduct(p, l.selections, i18n);
      if (!r.ok) return r;
      return {
        ok: true,
        line: {
          type: "product",
          refId: p.id,
          name: p.name,
          translations: nameTranslations(p),
          unitPrice: r.value.unitPrice,
          originalUnitPrice: r.value.unitPrice,
          quantity: l.quantity,
          lineTotal: r.value.unitPrice * l.quantity,
          modifiers: r.value.modifiers,
          components: [],
        },
      };
    }
    const d = dealsById.get(l.dealId);
    if (!d) return { ok: false, error: i18n.t("pricing.dealGone") };
    const r = priceDeal(d, l.choices, products, i18n);
    if (!r.ok) return r;
    return {
      ok: true,
      line: {
        type: "deal",
        refId: d.id,
        name: d.name,
        translations: nameTranslations(d),
        unitPrice: r.value.unitPrice,
        originalUnitPrice: r.value.originalUnitPrice,
        quantity: l.quantity,
        lineTotal: r.value.unitPrice * l.quantity,
        modifiers: [],
        components: r.value.components,
      },
    };
  });

  const subtotal = priced.reduce((sum, l) => sum + (l.ok ? l.line.lineTotal : 0), 0);
  return { lines: priced, subtotal, valid: priced.every((l) => l.ok) };
}
