import type { ReactNode } from "react";
import { BrandGlow } from "@/components/brand";
import { ClockIcon } from "@/components/icons";
import { formatDateTime } from "@/lib/dates";
import { ACTIVE_STATUSES, orderProgress, type Fulfilment, type OrderStatus } from "@/lib/order-status";
import { RESTAURANT } from "@/lib/restaurant";
import { cn } from "@/lib/utils";
import type { OrderDetail } from "@/server/services/orders";
import { ReopenWhatsApp } from "./reopen-whatsapp";

/** What the customer reads for each status: a headline and a line of explanation. */
function headline(status: OrderStatus, fulfilment: Fulfilment): [title: string, text: string] {
  const pickup = fulfilment === "pickup";
  switch (status) {
    case "PENDING":
      return ["En attente de confirmation", "Le restaurant confirme votre commande dès réception de votre message WhatsApp."];
    case "CONFIRMED":
      return ["Commande confirmée", "Le restaurant a bien reçu votre commande."];
    case "PREPARING":
      return ["En cuisine", "Votre commande est en préparation."];
    case "READY":
      return pickup ? ["Prête à retirer", "Votre commande vous attend au restaurant."] : ["Bientôt en route", "Votre commande attend son livreur."];
    case "OUT_FOR_DELIVERY":
      return ["En route", "Votre livreur arrive avec votre commande."];
    case "COMPLETED":
      return [pickup ? "Commande retirée" : "Commande livrée", "Bon appétit !"];
    case "CANCELLED":
      return ["Commande annulée", "Cette commande ne sera pas préparée."];
  }
}

type TrackedOrder = Pick<OrderDetail, "id" | "number" | "status" | "fulfilment" | "createdAt">;

/** Live status card at the top of a customer's order: headline, step bar, and what's next. */
export function OrderTracker({ order }: { order: TrackedOrder }) {
  const [title, text] = headline(order.status, order.fulfilment);
  const active = ACTIVE_STATUSES.includes(order.status);
  return (
    <section aria-labelledby="order-status" className="relative mt-6 overflow-hidden rounded-3xl bg-ink p-5 text-white sm:p-6">
      <BrandGlow />
      <div className="relative">
        <p className="text-sm text-white/60">
          Commande n°{order.number} · {formatDateTime(order.createdAt)}
        </p>
        <h2 id="order-status" className="mt-1 text-2xl font-extrabold tracking-tight">
          {title}
        </h2>
        <p className="mt-1 text-white/70">{text}</p>

        {order.status !== "CANCELLED" && <StepBar {...orderProgress(order.status, order.fulfilment)} />}

        {active && order.fulfilment === "delivery" && (
          <ul className="mt-5 flex flex-wrap gap-2 text-sm font-medium">
            <InfoChip icon={<ClockIcon className="size-4" />}>Délai habituel : {RESTAURANT.eta}</InfoChip>
          </ul>
        )}
        {order.status === "PENDING" && <ReopenWhatsApp orderId={order.id} />}
      </div>
    </section>
  );
}

/** One segment per step: done ones filled, the current one pulsing until the last. */
function StepBar({ steps, current }: { steps: number; current: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Avancement de la commande"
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
