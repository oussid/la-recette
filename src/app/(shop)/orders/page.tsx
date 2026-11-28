import { OrderList } from "@/components/order-list";
import { requireUser } from "@/server/auth/session";
import { listMyOrders } from "@/server/services/orders";

export default async function MyOrdersPage() {
  const user = await requireUser("/orders");
  return (
    <div className="space-y-3">
      <h1>My orders</h1>
      <OrderList orders={await listMyOrders(user)} hrefBase="/orders" />
    </div>
  );
}
