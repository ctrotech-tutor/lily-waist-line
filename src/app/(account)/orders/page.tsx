import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { OrderCard } from "@/features/orders/components/order-card";
import { getUserOrders } from "@/features/orders/queries";
import { requireUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "My orders — Lily Waist Line" };
export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = await requireUser(ROUTES.ORDERS);
  const orders = await getUserOrders(user.id).catch(() => []);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl text-neutral-950">My orders</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Track payment, shipping and delivery for everything you’ve ordered.
          </p>
        </div>
        <Link href={ROUTES.SHOP} className={buttonVariants({ variant: "outline" })}>
          Continue shopping
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
          <p className="font-medium text-neutral-900">No orders yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-neutral-500">
            When you place an order it will show up here with live payment and tracking status.
          </p>
          <Link href={ROUTES.SHOP} className={buttonVariants({ className: "mt-5" })}>
            Browse the shop
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} />
          ))}
        </div>
      )}
    </div>
  );
}
