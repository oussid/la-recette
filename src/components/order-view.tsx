import { Card } from "@/components/ui";
import { formatMAD } from "@/lib/money";
import type { OrderDetail } from "@/server/services/orders";

type Item = OrderDetail["items"][number];

function Modifiers({ mods }: { mods: Item["modifiers"] }) {
  if (!mods.length) return null;
  return (
    <ul className="text-sm text-neutral-500">
      {mods.map((m) => (
        <li key={m.id}>
          {m.sectionLabel}: {m.quantity > 1 && `${m.quantity}× `}
          {m.optionName}
          {m.chargedPrice > 0 && ` (+${formatMAD(m.chargedPrice)})`}
        </li>
      ))}
    </ul>
  );
}

/** Order detail shared by the customer and admin views. */
export function OrderView({ order }: { order: OrderDetail }) {
  return (
    <div className="space-y-3">
      <Card className="space-y-1 text-sm">
        <p>
          <strong>Status:</strong> {order.status}
        </p>
        <p>
          <strong>{order.fulfilment === "delivery" ? "Delivery" : "Pickup"}</strong> · {order.customerName} · {order.phone}
        </p>
        {order.address && <p>{order.address}</p>}
        {order.notes && <p className="italic">“{order.notes}”</p>}
        <p className="text-neutral-500">{order.createdAt.toLocaleString("fr-MA")}</p>
      </Card>
      {order.items.map((item) => (
        <Card key={item.id} className="space-y-1">
          <div className="flex justify-between">
            <p className="font-semibold">
              {item.quantity}× {item.name}
            </p>
            <p>{formatMAD(item.lineTotal)}</p>
          </div>
          <Modifiers mods={item.modifiers} />
          {item.children.map((c) => (
            <div key={c.id} className="ml-3 border-l pl-2">
              <p className="text-sm">{c.name}</p>
              <Modifiers mods={c.modifiers} />
            </div>
          ))}
        </Card>
      ))}
      <div className="flex justify-between font-semibold">
        <span>Total (cash)</span>
        <span>{formatMAD(order.total)}</span>
      </div>
    </div>
  );
}
