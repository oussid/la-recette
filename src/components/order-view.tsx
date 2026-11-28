import { BanknoteIcon, ClockIcon, MapPinIcon, NoteIcon, StoreIcon, UserIcon } from "@/components/icons";
import { LineDetails, LineItem, OrderTotals, Price, QuantityTag } from "@/components/order-summary";
import { InfoRow, Section } from "@/components/page-parts";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDateTime } from "@/lib/dates";
import { formatMAD } from "@/lib/money";
import { componentUpcharge, modifierSummary, surcharge } from "@/lib/order-lines";
import { FULFILMENT_LABELS, PAYMENT_LABELS } from "@/lib/order-status";
import { RESTAURANT } from "@/lib/restaurant";
import { plural } from "@/lib/text";
import type { OrderDetail } from "@/server/services/orders";

/** Order detail shared by the customer and admin views: items, hand-over details, totals. */
export function OrderView({ order }: { order: OrderDetail }) {
  const units = order.items.reduce((n, i) => n + i.quantity, 0);
  return (
    <>
      <Section title="Articles" aside={plural(units, "article")}>
        <Card className="py-0">
          <CardContent>
            <ul className="divide-y divide-border">
              {order.items.map((item) => (
                <OrderItemLine key={item.id} item={item} />
              ))}
            </ul>
          </CardContent>
        </Card>
      </Section>

      <Section title={FULFILMENT_LABELS[order.fulfilment]}>
        <Card className="py-0">
          <CardContent className="divide-y divide-border">
            <InfoRow icon={<UserIcon />} title={order.customerName}>
              {order.phone}
            </InfoRow>
            {order.address ? (
              <InfoRow
                icon={<MapPinIcon />}
                title="Adresse"
                end={
                  <Button asChild variant="secondary" size="sm">
                    <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`} target="_blank" rel="noreferrer">
                      Carte
                    </a>
                  </Button>
                }
              >
                {order.address}
              </InfoRow>
            ) : (
              order.fulfilment === "pickup" && (
                <InfoRow icon={<StoreIcon />} title="Retrait au restaurant">
                  {RESTAURANT.name}
                </InfoRow>
              )
            )}
            {order.notes && (
              <InfoRow icon={<NoteIcon />} title="Remarques">
                {order.notes}
              </InfoRow>
            )}
            <InfoRow icon={<BanknoteIcon />} title="Paiement">
              {PAYMENT_LABELS[order.fulfilment]}
            </InfoRow>
            <InfoRow icon={<ClockIcon />} title="Passée le">
              {formatDateTime(order.createdAt)}
            </InfoRow>
          </CardContent>
        </Card>
      </Section>

      <Section title="Récapitulatif">
        <Card>
          <CardContent>
            <OrderTotals subtotal={order.subtotal} deliveryFee={order.fulfilment === "delivery" ? order.deliveryFee : undefined} />
          </CardContent>
        </Card>
      </Section>
    </>
  );
}

function OrderItemLine({ item }: { item: OrderDetail["items"][number] }) {
  return (
    <LineItem
      lead={<QuantityTag quantity={item.quantity} />}
      name={item.name}
      details={modifierSummary(item.modifiers)}
      end={
        <p className="text-right text-sm font-semibold">
          <Price value={item.lineTotal} />
          {item.quantity > 1 && <span className="block text-xs font-normal text-muted-foreground">{formatMAD(item.unitPrice)} l&apos;unité</span>}
        </p>
      }
    >
      {item.children.map((c) => (
        <div key={c.id} className="mt-2 border-l-2 border-border pl-3">
          <p className="text-sm font-medium">
            {c.name}
            <span className="font-normal text-muted-foreground">{surcharge(componentUpcharge(c))}</span>
          </p>
          <LineDetails lines={modifierSummary(c.modifiers)} />
        </div>
      ))}
    </LineItem>
  );
}
