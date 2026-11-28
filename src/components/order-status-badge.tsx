import { STATUS_LABELS, type OrderStatus } from "@/lib/order-status";

const COLORS: Record<OrderStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  PREPARING: "bg-violet-100 text-violet-800",
  READY: "bg-green-100 text-green-800",
  OUT_FOR_DELIVERY: "bg-sky-100 text-sky-800",
  COMPLETED: "bg-neutral-100 text-neutral-600",
  CANCELLED: "bg-red-100 text-red-700",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${COLORS[status]}`}>{STATUS_LABELS[status]}</span>;
}
