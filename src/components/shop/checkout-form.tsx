"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ErrorText, Field } from "@/components/ui";
import { cart, toPayload } from "@/lib/cart-store";
import { formatMAD } from "@/lib/money";
import type { Fulfilment } from "@/lib/order-status";
import { useAction } from "@/lib/use-action";
import { placeOrderAction } from "@/server/actions/shop";
import { useCartQuote } from "./use-cart-quote";

export function CheckoutForm({ defaultName }: { defaultName: string }) {
  const router = useRouter();
  const { lines, quote } = useCartQuote();
  const { run, pending, error } = useAction();
  const [form, setForm] = useState({ fulfilment: "delivery" as Fulfilment, customerName: defaultName, phone: "", address: "", notes: "" });
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (!lines.length) return <p>Your cart is empty.</p>;

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(placeOrderAction, { ...form, lines: toPayload(lines) }, (order) => {
          cart.clear();
          router.push(`/orders/${order.id}`);
        });
      }}
    >
      <div className="flex gap-4">
        {(["delivery", "pickup"] as const).map((f) => (
          <label key={f} className="flex items-center gap-2 font-normal">
            <input type="radio" name="fulfilment" checked={form.fulfilment === f} onChange={() => setForm((x) => ({ ...x, fulfilment: f }))} />
            {f === "delivery" ? "Delivery" : "Pickup"}
          </label>
        ))}
      </div>
      <Field label="Name"><input required value={form.customerName} onChange={set("customerName")} autoComplete="name" /></Field>
      <Field label="Phone" hint="06XXXXXXXX or +212…">
        <input required type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" inputMode="tel" />
      </Field>
      {form.fulfilment === "delivery" && (
        <Field label="Address"><textarea required value={form.address} onChange={set("address")} autoComplete="street-address" /></Field>
      )}
      <Field label="Notes"><textarea value={form.notes} onChange={set("notes")} /></Field>
      <p className="text-sm text-neutral-600">Payment: cash on delivery</p>
      <div className="flex justify-between font-semibold">
        <span>Total</span>
        <span>{quote ? formatMAD(quote.subtotal) : "…"}</span>
      </div>
      <ErrorText>{error}</ErrorText>
      <Button type="submit" className="w-full" disabled={pending || !quote?.valid}>
        {pending ? "Placing order…" : "Place order"}
      </Button>
    </form>
  );
}
