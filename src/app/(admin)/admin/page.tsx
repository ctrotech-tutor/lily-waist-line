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
import { AdminEmptyState, AdminPageHeader, AdminStatCard } from "@/features/admin/components/admin-kit";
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
      <AdminEmptyState
        icon={AlertTriangle}
        title="Dashboard unavailable"
        description="Metrics could not be loaded right now."
      />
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
      <AdminPageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="Store overview and recent orders."
      />

      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert) => (
            <Link
              key={alert.text}
              href={alert.href}
              className="flex items-center gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-3.5 text-sm font-medium text-amber-950 shadow-sm transition-all hover:-translate-y-px hover:bg-amber-100/70"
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
          <AdminStatCard key={kpi.label} label={kpi.label} value={kpi.value} icon={kpi.icon} href={kpi.href} />
        ))}
      </div>

      <Card className="border-rose-800/80 shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center gap-3 tracking-tight">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300">
              <ShoppingBag className="size-4.5" aria-hidden />
            </span>
            Recent orders
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {metrics.recentOrders.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-neutral-500">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-rose-100/70">
              {metrics.recentOrders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-6 py-3.5 transition-colors hover:bg-rose-900/60"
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
                    <span className="font-serif text-lg font-semibold tracking-tight text-rose-950">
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
