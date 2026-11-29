"use client";

import type { ComponentProps } from "react";
import { Badge, BadgeDot } from "@/components/ui/badge";
import { useI18n } from "@/i18n/client";
import type { OrderStatus } from "@/lib/order-status";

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
  const { messages } = useI18n();
  return (
    <Badge variant={TONES[status]}>
      <BadgeDot />
      {messages.orders.status[status]}
    </Badge>
  );
}
