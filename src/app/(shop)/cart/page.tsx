"use client";

import { Button, ButtonLink, Card, ErrorText } from "@/components/ui";
import { useCartQuote } from "@/components/shop/use-cart-quote";
import { cart } from "@/lib/cart-store";
import { formatMAD } from "@/lib/money";

export default function CartPage() {
  const { lines, quote, error } = useCartQuote();

  if (!lines.length) {
    return (
      <div className="space-y-3 text-center">
        <p>Votre panier est vide.</p>
        <ButtonLink href="/">Voir la carte</ButtonLink>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h1>Panier</h1>
      {lines.map((l, i) => {
        const q = quote?.lines[i];
        return (
          <Card key={l.key} className="space-y-1">
            <div className="flex justify-between gap-2">
              <p className="font-semibold">{l.name}</p>
              <p>{q?.ok ? formatMAD(q.line.lineTotal) : "…"}</p>
            </div>
            {l.summary.length > 0 && <p className="text-sm text-neutral-500">{l.summary.join(" · ")}</p>}
            {q && !q.ok && <ErrorText>{q.error}</ErrorText>}
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => cart.setQuantity(l.key, l.quantity - 1)}>−</Button>
              <span>{l.quantity}</span>
              <Button variant="secondary" onClick={() => cart.setQuantity(l.key, l.quantity + 1)}>+</Button>
              <Button variant="secondary" className="ml-auto" onClick={() => cart.setQuantity(l.key, 0)}>Retirer</Button>
            </div>
          </Card>
        );
      })}
      <ErrorText>{error}</ErrorText>
      <div className="flex items-center justify-between font-semibold">
        <span>Sous-total</span>
        <span>{quote ? formatMAD(quote.subtotal) : "…"}</span>
      </div>
      {quote && !quote.valid && <ErrorText>Retirez les articles indisponibles pour continuer.</ErrorText>}
      <ButtonLink href="/checkout" className={`w-full ${quote?.valid ? "" : "pointer-events-none opacity-50"}`}>
        Commander
      </ButtonLink>
    </div>
  );
}
