"use client";

import { ActionButton } from "@/components/action-button";
import { useI18n } from "@/i18n/client";
import { nextStatuses, primaryNextStatus, statusMovedMessage, type OrderStatus } from "@/lib/order-status";
import { updateOrderStatusAction } from "@/server/actions/admin";
import type { OrderDetail } from "@/server/services/orders";

type Order = Pick<OrderDetail, "id" | "number" | "status" | "fulfilment">;

/** The moves open to the order: the next step first, any other one, then cancelling. */
function moves(order: Order) {
  const all = nextStatuses(order.status, order.fulfilment);
  const primary = primaryNextStatus(order.status, order.fulfilment);
  return {
    primary,
    others: all.filter((s) => s !== primary && s !== "CANCELLED"),
    cancellable: all.includes("CANCELLED"),
  };
}

export const hasMoves = (order: Order) => nextStatuses(order.status, order.fulfilment).length > 0;

function Move({
  order,
  to,
  variant,
  size,
  compact = false,
  className = "w-full",
}: {
  order: Order;
  to: OrderStatus;
  variant: "default" | "secondary" | "destructive";
  size?: "lg" | "default";
  /** Shorter cancel label, for the phone bar. */
  compact?: boolean;
  className?: string;
}) {
  const i18n = useI18n();
  const { t, messages } = i18n;
  const cancel = to === "CANCELLED";
  return (
    <ActionButton
      action={updateOrderStatusAction}
      input={{ id: order.id, status: to }}
      variant={variant}
      size={size}
      success={statusMovedMessage(order.number, to, i18n)}
      confirm={
        cancel
          ? {
              title: t("admin.orders.cancelConfirm.title"),
              description: t("admin.orders.cancelConfirm.description"),
              confirmLabel: t("admin.orders.cancelOrder"),
            }
          : undefined
      }
      className={className}
    >
      {cancel ? t(compact ? "admin.orders.cancel" : "admin.orders.cancelOrder") : messages.orders.moveTo[to]}
    </ActionButton>
  );
}

/** Desktop: a card at the top of the side column. */
export function OrderActionsCard({ order }: { order: Order }) {
  const { t } = useI18n();
  const { primary, others, cancellable } = moves(order);
  return (
    <section aria-labelledby="order-actions" className="space-y-3 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border">
      <h2 id="order-actions" className="text-base font-bold">
        {t("admin.orders.nextStep")}
      </h2>
      {order.status === "PENDING" && (
        <p className="text-sm leading-snug text-muted-foreground">{t("admin.orders.confirmHint", { number: order.number })}</p>
      )}
      {primary && <Move order={order} to={primary} variant="default" size="lg" />}
      {others.map((s) => (
        <Move key={s} order={order} to={s} variant="secondary" />
      ))}
      {cancellable && <Move order={order} to="CANCELLED" variant="destructive" />}
    </section>
  );
}

/** Phones: the same moves, fixed to the bottom of the screen. */
export function OrderActionsBar({ order }: { order: Order }) {
  const { primary, others, cancellable } = moves(order);
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex max-w-xl items-start gap-2">
        {cancellable && <Move order={order} to="CANCELLED" variant="destructive" compact className="shrink-0" />}
        {others.map((s) => (
          <Move key={s} order={order} to={s} variant="secondary" className="flex-1" />
        ))}
        {primary && <Move order={order} to={primary} variant="default" className="flex-1" />}
      </div>
    </div>
  );
}
