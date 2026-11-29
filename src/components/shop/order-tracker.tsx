import type { ReactNode } from "react";
import { BrandGlow } from "@/components/brand";
import { ClockIcon } from "@/components/icons";
import { getI18n } from "@/i18n/server";
import type { Messages } from "@/i18n/messages";
import { ACTIVE_STATUSES, orderProgress, type Fulfilment, type OrderStatus } from "@/lib/order-status";
import { cn } from "@/lib/utils";
import type { OrderDetail } from "@/server/services/orders";
import { ReopenWhatsApp } from "./reopen-whatsapp";

type Step = keyof Messages["orders"]["tracker"];

/** Which headline and explanation the customer reads for each status (`messages.orders.tracker`). */
function trackerStep(status: OrderStatus, fulfilment: Fulfilment): Step {
  const pickup = fulfilment === "pickup";
  switch (status) {
    case "PENDING":
      return "pending";
    case "CONFIRMED":
      return "confirmed";
    case "PREPARING":
      return "preparing";
    case "READY":
      return pickup ? "readyPickup" : "readyDelivery";
    case "OUT_FOR_DELIVERY":
      return "outForDelivery";
    case "COMPLETED":
      return pickup ? "pickedUp" : "delivered";
    case "CANCELLED":
      return "cancelled";
  }
}

type TrackedOrder = Pick<OrderDetail, "id" | "number" | "status" | "fulfilment" | "createdAt">;

/** Live status card at the top of a customer's order: headline, step bar, and what's next. `eta`: the typical delivery time. */
export async function OrderTracker({ order, eta }: { order: TrackedOrder; eta: string }) {
  const { t, messages, dateTime } = await getI18n();
  const { title, text } = messages.orders.tracker[trackerStep(order.status, order.fulfilment)];
  const active = ACTIVE_STATUSES.includes(order.status);
  return (
    <section aria-labelledby="order-status" className="relative mt-6 overflow-hidden rounded-3xl bg-ink p-5 text-white sm:p-6">
      <BrandGlow />
      <div className="relative">
        <p className="text-sm text-white/60">
          {t("orders.placed", { number: order.number, date: dateTime(order.createdAt) })}
        </p>
        <h2 id="order-status" className="mt-1 text-2xl font-extrabold tracking-tight">
          {title}
        </h2>
        <p className="mt-1 text-white/70">{text}</p>

        {order.status !== "CANCELLED" && <StepBar label={t("orders.progress")} {...orderProgress(order.status, order.fulfilment)} />}

        {active && order.fulfilment === "delivery" && (
          <ul className="mt-5 flex flex-wrap gap-2 text-sm font-medium">
            <InfoChip icon={<ClockIcon className="size-4" />}>{t("orders.usualTime", { eta })}</InfoChip>
          </ul>
        )}
        {order.status === "PENDING" && <ReopenWhatsApp orderId={order.id} />}
      </div>
    </section>
  );
}

/** One segment per step: done ones filled, the current one pulsing until the last. */
function StepBar({ label, steps, current }: { label: string; steps: number; current: number }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={steps}
      aria-valuenow={current + 1}
      className="mt-5 flex gap-1.5"
    >
      {Array.from({ length: steps }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 flex-1 rounded-full",
            i <= current ? "bg-brand" : "bg-white/15",
            i === current && current < steps - 1 && "animate-pulse motion-reduce:animate-none",
          )}
        />
      ))}
    </div>
  );
}

/** Icon + text chip on the ink card. */
function InfoChip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/10">
      <span className="text-brand">{icon}</span>
      {children}
    </li>
  );
}
