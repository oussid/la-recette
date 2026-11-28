import { connection } from "next/server";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { ErrorText } from "@/components/ui";
import { whatsappNumber } from "@/env";
import { getCurrentUser } from "@/server/auth/session";

/** Guest checkout: no sign-in, the order is saved then sent to the restaurant over WhatsApp. */
export default async function CheckoutPage() {
  await connection(); // WHATSAPP_NUMBER is read at request time, not baked in at build
  const user = await getCurrentUser();
  return (
    <div className="space-y-4">
      <h1>Commande</h1>
      {whatsappNumber ? (
        <CheckoutForm defaultName={user?.name ?? ""} />
      ) : (
        <ErrorText>La commande en ligne n&apos;est pas disponible pour le moment. Merci d&apos;appeler le restaurant.</ErrorText>
      )}
    </div>
  );
}
