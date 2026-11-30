"use client";

import { BanknoteIcon, ClockIcon, MapPinIcon, NoteIcon, PhoneIcon, StoreIcon, UserIcon } from "@/components/icons";
import { LineDetails, LineItem, OrderTotals, Price, QuantityTag } from "@/components/order-summary";
import { InfoRow, Section } from "@/components/page-parts";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useI18n } from "@/i18n/client";
import { modifierSummary, unitCount, type SummaryAudience } from "@/lib/order-lines";
import { RESTAURANT } from "@/lib/restaurant";
import type { LocalizedOrder } from "@/server/services/orders";

type OrderDetail = LocalizedOrder;

/** Order detail shared by the customer and admin views: items, hand-over details, totals. */
export function OrderView({ order }: { order: OrderDetail }) {
  const { t, messages } = useI18n();
  return (
    <>
      <Section title={t("orders.items")} aside={t("common.items", { count: unitCount(order) })}>
        <OrderItemsCard order={order} />
      </Section>
      <Section title={messages.orders.fulfilment[order.fulfilment]}>
        <OrderHandoverCard order={order} />
      </Section>
      <Section title={t("cart.summary")}>
        <OrderTotalsCard order={order} />
      </Section>
    </>
  );
}

/** The ordered lines, with their choices and deal components. */
/** The order's lines. Staff see options under their group's name, customers under the title they answered. */
export function OrderItemsCard({ order, audience = "customer" }: { order: OrderDetail; audience?: SummaryAudience }) {
  return (
    <Card className="py-0">
      <CardContent>
        <ul className="divide-y divide-border">
          {order.items.map((item) => (
            <OrderItemLine key={item.id} item={item} audience={audience} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

/** Who, where, notes, payment and when: everything about handing the order over. `callable` adds a call button (staff). */
export function OrderHandoverCard({ order, callable = false }: { order: OrderDetail; callable?: boolean }) {
  const { t, messages, dateTime } = useI18n();
  return (
    <Card className="py-0">
      <CardContent className="divide-y divide-border">
        <InfoRow
          icon={<UserIcon />}
          title={order.customerName}
          end={
            callable &&
            order.phone && (
              <Button asChild variant="secondary" size="sm">
                <a href={`tel:${order.phone}`}>
                  <PhoneIcon className="size-4" />
                  {t("orders.call")}
                </a>
              </Button>
            )
          }
        >
          {order.phone && <bdi dir="ltr">{order.phone}</bdi>}
        </InfoRow>
        {order.address ? (
          <InfoRow
            icon={<MapPinIcon />}
            title={t("orders.address")}
            end={
              <Button asChild variant="secondary" size="sm">
                <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`} target="_blank" rel="noreferrer">
                  {t("orders.map")}
                </a>
              </Button>
            }
          >
            {order.address}
          </InfoRow>
        ) : (
          order.fulfilment === "pickup" && (
            <InfoRow icon={<StoreIcon />} title={t("orders.pickupAtRestaurant")}>
              {RESTAURANT.name}
            </InfoRow>
          )
        )}
        {order.notes && (
          <InfoRow icon={<NoteIcon />} title={t("orders.notes")}>
            {order.notes}
          </InfoRow>
        )}
        <InfoRow icon={<BanknoteIcon />} title={t("orders.paymentTitle")}>
          {messages.orders.payment[order.fulfilment]}
        </InfoRow>
        <InfoRow icon={<ClockIcon />} title={t("orders.placedAt")}>
          {dateTime(order.createdAt)}
        </InfoRow>
      </CardContent>
    </Card>
  );
}

/** Subtotal, delivery fee and total. */
export function OrderTotalsCard({ order }: { order: OrderDetail }) {
  return (
    <Card>
      <CardContent>
        <OrderTotals subtotal={order.subtotal} deliveryFee={order.fulfilment === "delivery" ? order.deliveryFee : undefined} />
      </CardContent>
    </Card>
  );
}

function OrderItemLine({ item, audience }: { item: OrderDetail["items"][number]; audience: SummaryAudience }) {
  const i18n = useI18n();
  return (
    <LineItem
      lead={<QuantityTag quantity={item.quantity} />}
      name={item.name}
      details={modifierSummary(item.modifiers, i18n, audience)}
      end={
        <p className="text-end text-sm font-semibold">
          <Price value={item.lineTotal} />
          {item.quantity > 1 && (
            <span className="block text-xs font-normal text-muted-foreground">{i18n.t("orders.unitPrice", { price: i18n.money(item.unitPrice) })}</span>
          )}
        </p>
      }
    >
      {item.children.map((c) => (
        <div key={c.id} className="mt-2 border-s-2 border-border ps-3">
          <p className="text-sm font-medium">{c.name}</p>
          <LineDetails lines={modifierSummary(c.modifiers, i18n, audience)} />
        </div>
      ))}
    </LineItem>
  );
}
