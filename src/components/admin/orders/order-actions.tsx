import { ActionButton } from "@/components/action-button";
import { nextStatuses, primaryNextStatus, STATUS_ACTIONS, STATUS_LABELS, type OrderStatus } from "@/lib/order-status";
import { updateOrderStatusAction } from "@/server/actions/admin";
import type { OrderDetail } from "@/server/services/orders";

type Order = Pick<OrderDetail, "id" | "number" | "status" | "fulfilment"> & Partial<Pick<OrderDetail, "phone" | "whatsappTo">>;

const cancelConfirmation = (order: Order) => ({
  title: "Annuler cette commande ?",
  description: order.whatsappTo
    ? "Le client verra sa commande annulée et en sera prévenu sur WhatsApp."
    : "Le client verra sa commande annulée. Pensez à le prévenir.",
  confirmLabel: "Annuler la commande",
});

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
  return (
    <ActionButton
      action={updateOrderStatusAction}
      input={{ id: order.id, status: to }}
      variant={variant}
      size={size}
      success={`Commande n°${order.number} : ${STATUS_LABELS[to].toLowerCase()}`}
      confirm={to === "CANCELLED" ? cancelConfirmation(order) : undefined}
      className={className}
    >
      {to !== "CANCELLED" ? STATUS_ACTIONS[to] : compact ? "Annuler" : "Annuler la commande"}
    </ActionButton>
  );
}

/** Desktop: a card at the top of the side column. */
export function OrderActionsCard({ order }: { order: Order }) {
  const { primary, others, cancellable } = moves(order);
  return (
    <section aria-labelledby="order-actions" className="space-y-3 rounded-2xl bg-card p-5 shadow-sm ring-1 ring-border">
      <h2 id="order-actions" className="text-base font-bold">
        Prochaine étape
      </h2>
      {/* wa.me orders only: bot orders (they carry a phone) reached staff when they were placed. */}
      {order.status === "PENDING" && !order.phone && (
        <p className="text-sm leading-snug text-muted-foreground">
          Confirmez quand le message WhatsApp de la commande n°{order.number} est arrivé.
        </p>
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
