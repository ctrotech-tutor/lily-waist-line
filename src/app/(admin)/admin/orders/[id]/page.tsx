import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, CreditCard, History, MapPin, Package, Truck, User } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FulfillmentPanel } from "@/features/admin/components/fulfillment-panel";
import { VerifyPaymentPanel } from "@/features/admin/components/verify-payment-panel";
import { requireAdminPage } from "@/features/admin/guards";
import { getAdminOrderDetail } from "@/features/admin/queries-orders";
import {
  OrderItemsList,
  OrderPlacedLine,
  OrderTotals,
  ShippingAddressCard,
} from "@/features/orders/components/order-detail-sections";
import {
  FulfillmentStatusBadge,
  PaymentStatusBadge,
} from "@/features/orders/components/status-badges";
import { getNextFulfillmentStatuses, type FulfillmentStatus } from "@/features/orders/policy";
import { getOrderPaymentProofs } from "@/features/payments/queries";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Admin order — Lily Waist Line" };
export const dynamic = "force-dynamic";

interface AdminOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminOrderDetailPage({ params }: AdminOrderDetailPageProps) {
  const { id } = await params;
  const admin = await requireAdminPage();

  const detail = await getAdminOrderDetail(id, { id: admin.id, role: admin.role }).catch(
    () => null,
  );
  if (!detail) notFound();

  const { order, customer, auditLogs } = detail;
  const proofs = await getOrderPaymentProofs(order.id).catch(() => []);
  const nextStatuses = getNextFulfillmentStatuses(
    order.fulfillmentStatus as FulfillmentStatus,
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={ROUTES.ADMIN_ORDERS}
          className="inline-flex items-center gap-1 text-sm font-medium text-rose-700 hover:underline"
        >
          <ChevronLeft className="size-4" aria-hidden /> All orders
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h1 className="font-serif text-3xl text-neutral-950">{order.orderNumber}</h1>
          <PaymentStatusBadge status={order.paymentStatus} />
          <FulfillmentStatusBadge status={order.fulfillmentStatus} />
        </div>
        <div className="mt-1">
          <OrderPlacedLine order={order} />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="size-5 text-neutral-400" aria-hidden /> Payment proofs
              </CardTitle>
            </CardHeader>
            <CardContent>
              {order.paymentStatus === "PENDING" ? (
                <VerifyPaymentPanel orderId={order.id} proofs={proofs} />
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-neutral-500">
                    Payment is {order.paymentStatus.toLowerCase()} — no further review needed.
                  </p>
                  <VerifyPaymentPanel orderId={order.id} proofs={proofs} />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="size-5 text-neutral-400" aria-hidden /> Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              <OrderItemsList order={order} />
            </CardContent>
          </Card>

          {auditLogs.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="size-5 text-neutral-400" aria-hidden /> Audit trail
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  {auditLogs.map((log) => (
                    <li key={log.id} className="flex flex-wrap justify-between gap-2">
                      <span className="font-medium text-neutral-900">{log.action}</span>
                      <span className="text-xs text-neutral-400">
                        {log.actorEmail ? `${log.actorEmail} · ` : ""}
                        {new Date(log.createdAt).toLocaleString("en-US")}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="size-5 text-neutral-400" aria-hidden /> Fulfillment &amp; tracking
              </CardTitle>
            </CardHeader>
            <CardContent>
              <FulfillmentPanel
                orderId={order.id}
                paymentStatus={order.paymentStatus}
                fulfillmentStatus={order.fulfillmentStatus}
                nextStatuses={nextStatuses}
                shipments={order.shipments}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="size-5 text-neutral-400" aria-hidden /> Customer
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-neutral-700">
              <p className="font-medium text-neutral-950">{customer.fullName}</p>
              <p>{customer.email}</p>
              {customer.phone && <p>Phone: {customer.phone}</p>}
              <Link
                href={`/orders/${order.id}`}
                className="mt-2 inline-block font-medium text-rose-700 underline-offset-4 hover:underline"
              >
                View as customer
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <OrderTotals order={order} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="size-5 text-neutral-400" aria-hidden /> Shipping address
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ShippingAddressCard order={order} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
