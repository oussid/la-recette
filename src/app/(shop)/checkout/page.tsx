import { CheckoutForm } from "@/components/shop/checkout-form";
import { requireUser } from "@/server/auth/session";

export default async function CheckoutPage() {
  const user = await requireUser("/checkout");
  return (
    <div className="space-y-4">
      <h1>Checkout</h1>
      <CheckoutForm defaultName={user.name} />
    </div>
  );
}
