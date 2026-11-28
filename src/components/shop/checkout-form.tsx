"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, buttonClass, ErrorText, Field } from "@/components/ui";
import { cart, cartKey, toPayload, useSentOrder } from "@/lib/cart-store";
import { formatMAD } from "@/lib/money";
import { FULFILMENT_LABELS, FULFILMENT_TYPES, type Fulfilment } from "@/lib/order-status";
import { useAction } from "@/lib/use-action";
import { placeOrderAction } from "@/server/actions/shop";
import { useCartQuote } from "./use-cart-quote";

export function CheckoutForm({ defaultName }: { defaultName: string }) {
  const router = useRouter();
  const { lines, quote, error: quoteError } = useCartQuote();
  const sent = useSentOrder();
  const { run, pending, error } = useAction();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ fulfilment: "delivery" as Fulfilment, customerName: defaultName, address: "", notes: "" });
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Already sent this exact cart: offer to reopen WhatsApp rather than creating a second order.
  if (sent && !editing && lines.length && sent.cartKey === cartKey(lines)) {
    return (
      <div className="space-y-3 text-center">
        <p>
          Votre commande <strong>n°{sent.number}</strong> est écrite dans WhatsApp. Appuyez sur <strong>Envoyer</strong> pour la
          transmettre au restaurant.
        </p>
        <a href={sent.url} className={`${buttonClass("whatsapp")} w-full`}>
          Rouvrir WhatsApp
        </a>
        <Button variant="secondary" className="w-full" onClick={() => setEditing(true)}>
          Modifier la commande
        </Button>
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => {
            cart.clear();
            router.push("/");
          }}
        >
          C&apos;est envoyé, nouvelle commande
        </Button>
      </div>
    );
  }

  if (!lines.length) return <p>Votre panier est vide.</p>;

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const payload = toPayload(lines);
        run(
          placeOrderAction,
          { ...form, lines: payload, replace: sent ? { id: sent.id, token: sent.token } : undefined },
          (order) => {
            cart.setSentOrder({ ...order, cartKey: cartKey(lines) });
            setEditing(false);
            window.location.href = order.url;
          },
        );
      }}
    >
      {sent && (
        <div className="space-y-1 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          <p>Si le restaurant n&apos;a pas encore traité votre commande n°{sent.number}, ce nouvel envoi la remplacera.</p>
          <button type="button" className="underline" onClick={() => cart.forgetSentOrder()}>
            Non, c&apos;est une commande séparée
          </button>
        </div>
      )}
      <div className="flex gap-4">
        {FULFILMENT_TYPES.map((f) => (
          <label key={f} className="flex items-center gap-2 font-normal">
            <input type="radio" name="fulfilment" checked={form.fulfilment === f} onChange={() => setForm((x) => ({ ...x, fulfilment: f }))} />
            {FULFILMENT_LABELS[f]}
          </label>
        ))}
      </div>
      <Field label="Nom"><input required minLength={2} value={form.customerName} onChange={set("customerName")} autoComplete="name" /></Field>
      {form.fulfilment === "delivery" && (
        <Field label="Adresse" hint="Quartier, rue, immeuble, étage…">
          <textarea required value={form.address} onChange={set("address")} autoComplete="street-address" />
        </Field>
      )}
      <Field label="Remarques"><textarea value={form.notes} onChange={set("notes")} placeholder="Sans oignons, code d'entrée…" /></Field>
      <p className="text-sm text-neutral-600">
        Paiement : espèces {form.fulfilment === "delivery" ? "à la livraison" : "au retrait"}
      </p>
      <div className="flex justify-between font-semibold">
        <span>Total</span>
        <span>{quote ? formatMAD(quote.subtotal) : "…"}</span>
      </div>
      {quote && !quote.valid && <ErrorText>Certains articles ne sont plus disponibles. Retirez-les du panier pour continuer.</ErrorText>}
      <ErrorText>{error ?? quoteError}</ErrorText>
      <Button type="submit" variant="whatsapp" className="w-full" disabled={pending || !quote?.valid}>
        {pending ? "Préparation…" : "Commander sur WhatsApp"}
      </Button>
      <p className="text-center text-xs text-neutral-500">WhatsApp s&apos;ouvre avec votre commande déjà écrite : il ne reste qu&apos;à appuyer sur Envoyer.</p>
    </form>
  );
}
