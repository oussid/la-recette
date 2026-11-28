import Link from "next/link";
import { OrderList } from "@/components/order-list";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/order-status";
import { listOrdersAdmin } from "@/server/services/orders";

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const raw = (await searchParams).status;
  const status = ORDER_STATUSES.find((s) => s === raw) as OrderStatus | undefined;
  const orders = await listOrdersAdmin(status);
  return (
    <div className="space-y-3">
      <h1>Orders</h1>
      <nav className="flex gap-2 overflow-x-auto text-xs">
        <Link href="/admin/orders" className={!status ? "font-bold" : ""}>ALL</Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={`/admin/orders?status=${s}`} className={s === status ? "font-bold" : ""}>{s}</Link>
        ))}
      </nav>
      <OrderList orders={orders} hrefBase="/admin/orders" />
    </div>
  );
}
