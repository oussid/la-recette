import { FulfilmentIcon, ForwardIcon } from "@/components/icons";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { localize, type Localized } from "@/i18n/content";
import { Link } from "@/i18n/navigation";
import { getI18n } from "@/i18n/server";
import type { I18n } from "@/i18n/translator";
import { isStalePending } from "@/lib/order-status";
import { cn } from "@/lib/utils";
import type { OrderRow } from "@/server/services/orders";

/** Order cards linking to `{hrefBase}/{id}`. `showCustomer` adds who ordered, for the kitchen. Server-rendered: times are relative to now. */
export async function OrderList({ orders, hrefBase, showCustomer = false }: { orders: OrderRow[]; hrefBase: string; showCustomer?: boolean }) {
  const i18n = await getI18n();
  if (!orders.length) return <p className="py-6 text-center text-muted-foreground">{i18n.t("orders.none")}</p>;
  return (
    <ul className="space-y-3">
      {orders.map((o) => (
        <li key={o.id}>
          <OrderCard order={localize(o, i18n.locale)} href={`${hrefBase}/${o.id}`} showCustomer={showCustomer} i18n={i18n} />
        </li>
      ))}
    </ul>
  );
}

type Props = { order: Localized<OrderRow>; href: string; showCustomer: boolean; i18n: I18n };

function OrderCard({ order: o, href, showCustomer, i18n: { t, money, messages, timeAgo } }: Props) {
  const stale = isStalePending(o);
  return (
    <Link href={href} className="group block rounded-2xl transition active:scale-[0.99]">
      <Card className={cn("transition-shadow group-hover:shadow-md", stale && "opacity-60")}>
        <CardContent className="flex items-center gap-3.5">
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft">
            <FulfilmentIcon fulfilment={o.fulfilment} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <p className="truncate font-bold">
                {showCustomer ? `${t("orders.number", { number: o.number })} · ${o.customerName}` : t("orders.title", { number: o.number })}
              </p>
              <p className="shrink-0 font-semibold tabular-nums">{money(o.total)}</p>
            </div>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">
              {o.items.map((i) => `${i.quantity}× ${i.name}`).join(messages.common.listSeparator)}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <OrderStatusBadge status={o.status} />
              <span>
                {messages.orders.fulfilment[o.fulfilment]} · {timeAgo(o.createdAt)}
                {stale && ` · ${t("orders.neverSent")}`}
              </span>
            </div>
          </div>
          <ForwardIcon className="text-muted-foreground transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
        </CardContent>
      </Card>
    </Link>
  );
}
