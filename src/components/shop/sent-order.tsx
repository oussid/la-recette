"use client";

import { ChatIcon } from "@/components/icons";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import type { SentOrder as SentOrderData } from "@/lib/cart-store";

/** After the order was written into WhatsApp: the customer still has to press Send there. */
export function SentOrder({ order, onEdit, onDone }: { order: SentOrderData; onEdit: () => void; onDone: () => void }) {
  const { t, rich } = useI18n();
  return (
    <EmptyState
      tone="success"
      icon={<ChatIcon />}
      title={t("checkout.sent.title")}
      action={
        <>
          <Button asChild variant="whatsapp" size="lg">
            <a href={order.url}>
              <ChatIcon />
              {t("checkout.sent.reopen")}
            </a>
          </Button>
          <Button variant="secondary" size="lg" onClick={onEdit}>
            {t("checkout.sent.edit")}
          </Button>
          <Button variant="ghost" onClick={onDone}>
            {t("checkout.sent.done")}
          </Button>
        </>
      }
    >
      {rich("checkout.sent.body", {
        order: <strong className="text-ink">{t("orders.number", { number: order.number })}</strong>,
        send: <strong className="text-ink">{t("checkout.sent.send")}</strong>,
      })}
    </EmptyState>
  );
}
