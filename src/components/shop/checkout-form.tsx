"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, type ChangeEvent } from "react";
import { FormField } from "@/components/form-field";
import { AlertIcon, BanknoteIcon, StoreIcon } from "@/components/icons";
import { PageBodySkeleton } from "@/components/layout/page-shell";
import { LineItem, OrderTotals, Price, QuantityTag } from "@/components/order-summary";
import { BottomBar, InfoRow, Section } from "@/components/page-parts";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cart, cartKey, toPayload, useSentOrder } from "@/lib/cart-store";
import { PAYMENT_LABELS, type Fulfilment } from "@/lib/order-status";
import { deliveryFeeFor, RESTAURANT } from "@/lib/restaurant";
import { useAction } from "@/lib/use-action";
import { useHydrated } from "@/lib/use-hydrated";
import { placeOrderAction } from "@/server/actions/shop";
import { EmptyCart } from "./cart-view";
import { FulfilmentPicker } from "./fulfilment-picker";
import { SentOrder } from "./sent-order";
import { useCartQuote } from "./use-cart-quote";

type Form = { fulfilment: Fulfilment; customerName: string; phone: string; address: string; notes: string };

/**
 * Guest checkout: how to get the order, who it is for, then the recap.
 * - `bot`: submitting places the order (staff get it on WhatsApp) and opens its tracking page.
 * - `link`: submitting saves the order and opens WhatsApp with it written out; coming back
 *   shows how to finish sending it.
 */
export function CheckoutForm({ mode, defaultName }: { mode: "bot" | "link"; defaultName: string }) {
  const bot = mode === "bot";
  const router = useRouter();
  const id = useId();
  const hydrated = useHydrated();
  const { lines, quote, lineQuote, error: quoteError } = useCartQuote();
  const sent = useSentOrder();
  const { run, pending, error } = useAction();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Form>({
    fulfilment: "delivery",
    customerName: defaultName,
    phone: "",
    address: "",
    notes: "",
  });
  const set = (k: keyof Form) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (!hydrated) return <PageBodySkeleton label="Chargement de la commande" />;

  // Already sent this exact cart: offer to reopen WhatsApp rather than creating a second order.
  if (!bot && sent && !editing && lines.length && sent.cartKey === cartKey(lines)) {
    return (
      <SentOrder
        order={sent}
        onEdit={() => setEditing(true)}
        onDone={() => {
          cart.clear();
          router.push("/");
        }}
      />
    );
  }

  if (!lines.length) return <EmptyCart>Ajoutez des plats depuis la carte avant de passer commande.</EmptyCart>;

  const delivery = form.fulfilment === "delivery";
  const fee = delivery ? deliveryFeeFor("delivery") : undefined;
  const unavailable = quote !== null && !quote.valid;
  const problem = unavailable ? "Certains articles ne sont plus disponibles. Retirez-les du panier pour continuer." : (error ?? quoteError);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const replace = !bot && sent ? { id: sent.id, token: sent.token } : undefined;
        const { phone, ...rest } = form;
        run(placeOrderAction, { ...rest, ...(bot && { phone }), lines: toPayload(lines), replace }, (order) => {
          if (!order.url) {
            // Bot: the restaurant already has it. Start over and follow the order.
            cart.clear();
            router.replace(`/suivi/${order.trackingToken}`);
            return;
          }
          cart.setSentOrder({ id: order.id, token: order.token, number: order.number, url: order.url, cartKey: cartKey(lines) });
          setEditing(false);
          window.location.href = order.url;
        });
      }}
    >
      {!bot && sent && (
        <Alert variant="warning" className="mt-6">
          <AlertIcon />
          <AlertDescription>
            <p>Si le restaurant n&apos;a pas encore traité votre commande n°{sent.number}, ce nouvel envoi la remplacera.</p>
            <button type="button" className="font-semibold underline underline-offset-2" onClick={() => cart.forgetSentOrder()}>
              Non, c&apos;est une commande séparée
            </button>
          </AlertDescription>
        </Alert>
      )}

      <div className="pt-6">
        <FulfilmentPicker value={form.fulfilment} onChange={(fulfilment) => setForm((f) => ({ ...f, fulfilment }))} />
      </div>

      {delivery ? (
        <Section title="Adresse de livraison">
          <FormField label="Adresse" htmlFor={`${id}-address`} hint="Quartier, rue, immeuble, étage…">
            <Textarea id={`${id}-address`} required value={form.address} onChange={set("address")} autoComplete="street-address" />
          </FormField>
        </Section>
      ) : (
        <Section title="Retrait">
          <Card className="py-0">
            <CardContent>
              <InfoRow icon={<StoreIcon />} title={RESTAURANT.name}>
                Votre commande vous attendra au restaurant.
              </InfoRow>
            </CardContent>
          </Card>
        </Section>
      )}

      <Section title="Vos informations">
        <div className="space-y-5">
          <FormField label="Nom" htmlFor={`${id}-name`}>
            <Input id={`${id}-name`} required minLength={2} maxLength={80} value={form.customerName} onChange={set("customerName")} autoComplete="name" />
          </FormField>
          {bot && (
            <FormField label="Téléphone" htmlFor={`${id}-phone`} hint="Le restaurant vous appelle si besoin.">
              <Input
                id={`${id}-phone`}
                type="tel"
                inputMode="tel"
                required
                maxLength={30}
                value={form.phone}
                onChange={set("phone")}
                autoComplete="tel"
                placeholder="06 12 34 56 78"
              />
            </FormField>
          )}
          <FormField label="Remarques pour le restaurant" htmlFor={`${id}-notes`} hint="Facultatif">
            <Textarea
              id={`${id}-notes`}
              maxLength={500}
              value={form.notes}
              onChange={set("notes")}
              placeholder="Sans oignons, code d'entrée…"
              className="min-h-16"
            />
          </FormField>
        </div>
      </Section>

      <Section title="Paiement">
        <Card className="py-0">
          <CardContent>
            <InfoRow icon={<BanknoteIcon />} title={PAYMENT_LABELS[form.fulfilment]}>
              Réglez en espèces à la remise de la commande.
            </InfoRow>
          </CardContent>
        </Card>
      </Section>

      <Section
        title="Récapitulatif"
        aside={
          <Link href="/cart" className="font-semibold text-foreground underline-offset-2 hover:underline">
            Modifier
          </Link>
        }
      >
        <Card className="py-0">
          <CardContent>
            <ul className="divide-y divide-border">
              {lines.map((l) => {
                const q = lineQuote(l.key);
                return (
                  <LineItem
                    key={l.key}
                    lead={<QuantityTag quantity={l.quantity} />}
                    name={l.name}
                    details={l.summary}
                    error={q && !q.ok ? q.error : undefined}
                    end={q?.ok === false ? undefined : <Price value={q?.line.lineTotal} className="text-sm" />}
                  />
                );
              })}
            </ul>
            <div className="border-t border-border py-4">
              <OrderTotals subtotal={quote?.subtotal ?? null} deliveryFee={fee} />
            </div>
          </CardContent>
        </Card>
      </Section>

      {problem && (
        <Alert variant="destructive" className="mt-6">
          <AlertIcon />
          <AlertDescription>{problem}</AlertDescription>
        </Alert>
      )}

      <p className="pt-6 text-center text-sm text-muted-foreground">
        {bot
          ? "Votre commande part directement au restaurant. Suivez-la ensuite sur la page de suivi, ou sur WhatsApp si vous le souhaitez."
          : "WhatsApp s'ouvre avec votre commande déjà écrite : il ne reste qu'à appuyer sur Envoyer."}
      </p>

      <BottomBar>
        <Button type="submit" variant={bot ? "default" : "whatsapp"} size="lg" disabled={pending || !quote?.valid}>
          {pending && <Spinner />}
          <span className="flex-1 truncate text-left">
            {pending ? (bot ? "Envoi…" : "Préparation…") : bot ? "Commander" : "Commander sur WhatsApp"}
          </span>
          <Price value={quote && quote.subtotal + (fee ?? 0)} />
        </Button>
      </BottomBar>
    </form>
  );
}
