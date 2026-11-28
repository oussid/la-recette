import type { ComponentProps } from "react";
import { Badge, BadgeDot } from "@/components/ui/badge";
import { STATUS_LABELS, type OrderStatus } from "@/lib/order-status";

const TONES: Record<OrderStatus, ComponentProps<typeof Badge>["variant"]> = {
  PENDING: "amber",
  CONFIRMED: "blue",
  PREPARING: "violet",
  READY: "green",
  OUT_FOR_DELIVERY: "sky",
  COMPLETED: "default",
  CANCELLED: "red",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge variant={TONES[status]}>
      <BadgeDot />
      {STATUS_LABELS[status]}
    </Badge>
  );
}
