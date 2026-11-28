import { OrderStatusBadge } from "@/components/order-status-badge";
import { Card } from "@/components/ui";
import { formatDateTime } from "@/lib/dates";
import { formatMAD } from "@/lib/money";
import { FULFILMENT_LABELS } from "@/lib/order-status";
import type { OrderDetail } from "@/server/services/orders";

type Item = OrderDetail["items"][number];

function Modifiers({ mods }: { mods: Item["modifiers"] }) {
  if (!mods.length) return null;
  return (
    <ul className="text-sm text-neutral-500">
      {mods.map((m) => (
        <li key={m.id}>
          {m.sectionLabel} : {m.optionName}
          {m.quantity > 1 && ` ×${m.quantity}`}
          {m.chargedPrice > 0 && ` (+${formatMAD(m.chargedPrice)})`}
        </li>
      ))}
    </ul>
  );
}

/** Order detail shared by the customer and admin views. */
export function OrderView({ order }: { order: OrderDetail }) {
  const mapsUrl = order.address && `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address)}`;
  return (
    <div className="space-y-3">
      <Card className="space-y-1 text-sm">
        <div className="flex items-center justify-between">
          <strong>{FULFILMENT_LABELS[order.fulfilment]}</strong>
          <OrderStatusBadge status={order.status} />
        </div>
        <p>
          {order.customerName}
          {order.phone && ` · ${order.phone}`}
        </p>
        {order.address && mapsUrl && (
          <p>
            {order.address}{" "}
            <a href={mapsUrl} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2">
              Voir sur la carte
            </a>
          </p>
        )}
        {order.notes && <p className="italic">« {order.notes} »</p>}
        <p className="text-neutral-500">{formatDateTime(order.createdAt)}</p>
      </Card>
      {order.items.map((item) => (
        <Card key={item.id} className="space-y-1">
          <div className="flex justify-between gap-2">
            <p className="font-semibold">
              {item.quantity}× {item.name}
            </p>
            <p className="text-right">
              {formatMAD(item.lineTotal)}
              {item.quantity > 1 && <span className="block text-xs text-neutral-500">{formatMAD(item.unitPrice)} l&apos;unité</span>}
            </p>
          </div>
          <Modifiers mods={item.modifiers} />
          {item.children.map((c) => {
            const upcharge = c.unitPrice - c.modifiers.reduce((sum, m) => sum + m.chargedPrice, 0);
            return (
              <div key={c.id} className="ml-3 border-l pl-2">
                <p className="text-sm">
                  {c.name}
                  {upcharge > 0 && <span className="text-neutral-500"> (+{formatMAD(upcharge)})</span>}
                </p>
                <Modifiers mods={c.modifiers} />
              </div>
            );
          })}
        </Card>
      ))}
      <div className="space-y-1">
        {order.deliveryFee > 0 && (
          <>
            <div className="flex justify-between text-sm">
              <span>Sous-total</span>
              <span>{formatMAD(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Frais de livraison</span>
              <span>{formatMAD(order.deliveryFee)}</span>
            </div>
          </>
        )}
        <div className="flex justify-between font-semibold">
          <span>Total (espèces)</span>
          <span>{formatMAD(order.total)}</span>
        </div>
      </div>
    </div>
  );
}
