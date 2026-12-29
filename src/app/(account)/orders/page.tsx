import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, PackageSearch } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { OrderCard } from "@/features/orders/components/order-card";
import { getUserOrders } from "@/features/orders/queries";
import { requireUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "My orders" };
export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const user = await requireUser(ROUTES.ORDERS);
  const orders = await getUserOrders(user.id).catch(() => []);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-3">
          <p className="flex items-center gap-3 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-rose-700">
            <span aria-hidden className="h-px w-8 bg-gold" />
            Orders
          </p>
          <div>
            <h2 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">
              My <em className="italic text-rose-800">orders</em>
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-500">
              Track payment, shipping and delivery for everything you have ordered.
            </p>
          </div>
        </div>
        <Link href={ROUTES.SHOP} className={cn(buttonVariants({ variant: "outline" }), "hidden sm:inline-flex")}>
          Continue shopping
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="brand-sheen flex flex-col items-center gap-5 rounded-[2rem] border border-rose-100 bg-gradient-to-br from-white to-blush/50 px-6 py-16 text-center shadow-soft">
          <span className="flex size-16 items-center justify-center rounded-full bg-rose-100 text-rose-800">
            <PackageSearch className="size-7" aria-hidden />
          </span>
          <div className="space-y-2">
            <h3 className="font-serif text-3xl tracking-tight text-neutral-950">No orders yet</h3>
            <p className="mx-auto max-w-sm text-sm leading-relaxed text-neutral-500">
              When you place an order it will show up here with live payment and tracking
              status.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href={ROUTES.SHOP} className={cn(buttonVariants({ size: "lg" }))}>
              Browse the shop <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href={ROUTES.FIT_FINDER} className={buttonVariants({ size: "lg", variant: "outline" })}>
              Find your fit first
            </Link>
          </div>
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
