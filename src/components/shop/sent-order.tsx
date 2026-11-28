import { ChatIcon } from "@/components/icons";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import type { SentOrder as SentOrderData } from "@/lib/cart-store";

/** After the order was written into WhatsApp: the customer still has to press Send there. */
export function SentOrder({ order, onEdit, onDone }: { order: SentOrderData; onEdit: () => void; onDone: () => void }) {
  return (
    <EmptyState
      tone="success"
      icon={<ChatIcon />}
      title="Plus qu'une étape !"
      action={
        <>
          <Button asChild variant="whatsapp" size="lg">
            <a href={order.url}>
              <ChatIcon />
              Rouvrir WhatsApp
            </a>
          </Button>
          <Button variant="secondary" size="lg" onClick={onEdit}>
            Modifier la commande
          </Button>
          <Button variant="ghost" onClick={onDone}>
            C&apos;est envoyé, nouvelle commande
          </Button>
        </>
      }
    >
      Votre commande <strong className="text-ink">n°{order.number}</strong> est écrite dans WhatsApp. Appuyez sur{" "}
      <strong className="text-ink">Envoyer</strong> pour la transmettre au restaurant.
    </EmptyState>
  );
}
