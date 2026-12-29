import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  Banknote,
  Boxes,
  Clock3,
  CreditCard,
  Package,
  ShoppingBag,
  Users,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdminPage } from "@/features/admin/guards";
import { ActionQueue } from "@/features/admin/components/action-queue";
import { getDashboardMetrics } from "@/features/admin/queries-dashboard";
import { getAdminActionQueue } from "@/features/admin/queries-action-queue";
import { formatPrice } from "@/features/catalog/pricing";
import {
  FulfillmentStatusBadge,
  PaymentStatusBadge,
} from "@/features/orders/components/status-badges";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Admin dashboard" };
export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireAdminPage();
  const [metrics, actionQueue] = await Promise.all([
    getDashboardMetrics().catch(() => null),
    getAdminActionQueue().catch(() => []),
  ]);

  if (!metrics) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
        <p className="font-medium text-neutral-900">Dashboard unavailable</p>
        <p className="mt-1 text-sm text-neutral-500">Metrics could not be loaded right now.</p>
      </div>
    );
  }

  const kpis = [
    {
      label: "Revenue (paid orders)",
      value: formatPrice(metrics.revenue),
      icon: Banknote,
      href: ROUTES.ADMIN_ORDERS,
    },
    {
      label: "Total orders",
      value: String(metrics.totalOrders),
      icon: ShoppingBag,
      href: ROUTES.ADMIN_ORDERS,
    },
    {
      label: "Awaiting payment",
      value: String(metrics.pendingPaymentOrders),
      icon: Clock3,
      href: `${ROUTES.ADMIN_ORDERS}?paymentStatus=PENDING`,
    },
    {
      label: "In fulfillment",
      value: String(metrics.processingOrders),
      icon: Package,
      href: `${ROUTES.ADMIN_ORDERS}?fulfillmentStatus=PROCESSING`,
    },
    {
      label: "Proofs to review",
      value: String(metrics.pendingProofs),
      icon: CreditCard,
      href: ROUTES.ADMIN_ORDERS,
    },
    {
      label: "Customers",
      value: String(metrics.totalCustomers),
      icon: Users,
      href: ROUTES.ADMIN_CUSTOMERS,
    },
    {
      label: "Active products",
      value: `${metrics.activeProducts} / ${metrics.totalProducts}`,
      icon: Boxes,
      href: ROUTES.ADMIN_PRODUCTS,
    },
  ];

  const alerts: Array<{ text: string; href: string }> = [];
  if (metrics.pendingProofs > 0) {
    alerts.push({
      text: `${metrics.pendingProofs} payment proof${metrics.pendingProofs === 1 ? "" : "s"} awaiting review.`,
      href: ROUTES.ADMIN_ORDERS,
    });
  }
  if (metrics.expiringUnpaidOrders > 0) {
    alerts.push({
      text: `${metrics.expiringUnpaidOrders} unpaid order${metrics.expiringUnpaidOrders === 1 ? "" : "s"} about to expire (24h window ending).`,
      href: `${ROUTES.ADMIN_ORDERS}?paymentStatus=PENDING`,
    });
  }
  if (metrics.lowStockVariants > 0 || metrics.outOfStockVariants > 0) {
    alerts.push({
      text: `${metrics.lowStockVariants} low-stock and ${metrics.outOfStockVariants} out-of-stock variants need attention.`,
      href: ROUTES.ADMIN_PRODUCTS,
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-neutral-950">Dashboard</h1>
        <p className="mt-1 text-sm text-neutral-500">Store overview and recent orders.</p>
      </div>

      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert) => (
            <Link
              key={alert.text}
              href={alert.href}
              className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 hover:bg-amber-100/70"
            >
              <AlertTriangle className="size-4 shrink-0" aria-hidden />
              {alert.text}
            </Link>
          ))}
        </div>
      )}

      <ActionQueue items={actionQueue} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Link key={kpi.label} href={kpi.href} className="block">
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardContent className="pt-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-neutral-500">{kpi.label}</span>
                  <kpi.icon className="size-5 text-rose-700/70" aria-hidden />
                </div>
                <p className="mt-2 text-2xl font-semibold text-neutral-950">{kpi.value}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent orders</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {metrics.recentOrders.length === 0 ? (
            <p className="px-5 pb-5 text-sm text-neutral-500">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {metrics.recentOrders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 transition-colors hover:bg-neutral-50"
                  >
                    <span className="font-semibold text-neutral-950">{order.orderNumber}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-neutral-900">
                        {order.user.fullName}
                      </span>
                      <span className="block text-xs text-neutral-500">
                        {new Date(order.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5">
                      <PaymentStatusBadge status={order.paymentStatus} />
                      <FulfillmentStatusBadge status={order.fulfillmentStatus} />
                    </span>
                    <span className="font-semibold text-neutral-950">
                      {formatPrice(order.total, order.currency)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
