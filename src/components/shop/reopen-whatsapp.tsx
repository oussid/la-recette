"use client";

import { ChatIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/client";
import { useSentOrder } from "@/lib/cart-store";

/** For a pending order sent from this browser: a way back to the WhatsApp message, if it was never sent. */
export function ReopenWhatsApp({ orderId }: { orderId: string }) {
  const { t } = useI18n();
  const sent = useSentOrder();
  if (sent?.id !== orderId) return null;
  return (
    <Button asChild variant="whatsapp" className="mt-5">
      <a href={sent.url}>
        <ChatIcon />
        {t("orders.reopenWhatsApp")}
      </a>
    </Button>
  );
}
