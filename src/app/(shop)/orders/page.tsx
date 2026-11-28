import { connection } from "next/server";
import { OrderList } from "@/components/order-list";
import { requireUser } from "@/server/auth/session";
import { listMyOrders } from "@/server/services/orders";

export default async function MyOrdersPage() {
  const user = await requireUser("/orders");
  const orders = await listMyOrders(user);
  await connection();
  return (
    <div className="space-y-3">
      <h1>Mes commandes</h1>
      <OrderList orders={orders} hrefBase="/orders" />
    </div>
  );
}
