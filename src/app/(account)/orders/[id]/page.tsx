import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Camera, ChevronLeft, CreditCard, MapPin, Package, UploadCloud } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CancelOrderButton } from "@/features/orders/components/cancel-order-button";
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
import { TrackingTimeline } from "@/features/orders/components/tracking-timeline";
import { canCustomerCancelOrder } from "@/features/orders/policy";
import { getOrderDetailForViewer } from "@/features/orders/queries";
import { PhotoUploadForm } from "@/features/photos/components/photo-upload-form";
import { ProofUploadForm } from "@/features/payments/components/proof-upload-form";
import { getOrderPaymentProofs } from "@/features/payments/queries";
import { ORDER_PAYMENT_PROOF_WINDOW_MS } from "@/features/inventory/policy";
import { requireUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Order details" };
export const dynamic = "force-dynamic";

const PROOF_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-900",
  VERIFIED: "bg-emerald-100 text-emerald-900",
  REJECTED: "bg-rose-100 text-rose-900",
};

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function OrderDetailPage({ params }: OrderDetailPageProps) {
  const { id } = await params;
  const user = await requireUser(ROUTES.ORDERS);

  const order = await getOrderDetailForViewer(id, { id: user.id, role: user.role }).catch(
    () => null,
  );
  if (!order) notFound();

  const proofs = await getOrderPaymentProofs(order.id).catch(() => []);
  const createdAt = new Date(order.createdAt);
  const proofDeadline = new Date(createdAt.getTime() + ORDER_PAYMENT_PROOF_WINDOW_MS);
  const showProofUpload =
    order.paymentStatus === "PENDING" &&
    order.fulfillmentStatus !== "CANCELLED" &&
    new Date() < proofDeadline;
  const showCancel = canCustomerCancelOrder(order);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={ROUTES.ORDERS}
          className="inline-flex items-center gap-1 text-sm font-medium text-rose-700 hover:underline"
        >
          <ChevronLeft className="size-4" aria-hidden /> All orders
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <h2 className="font-serif text-2xl text-neutral-950">{order.orderNumber}</h2>
          <PaymentStatusBadge status={order.paymentStatus} />
          <FulfillmentStatusBadge status={order.fulfillmentStatus} />
        </div>
        <div className="mt-1">
          <OrderPlacedLine order={order} />
        </div>
      </div>

      {order.paymentStatus === "REJECTED" && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          Your payment proof was rejected and this order was cancelled. Please place a new
          order when you’re ready. Contact support if you think this was a mistake.
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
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

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UploadCloud className="size-5 text-neutral-400" aria-hidden /> Payment proofs
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {proofs.length === 0 ? (
                <p className="text-sm text-neutral-500">No payment proofs uploaded yet.</p>
              ) : (
                <ul className="space-y-2">
                  {proofs.map((proof) => (
                    <li
                      key={proof.id}
                      className="flex flex-wrap items-center gap-3 rounded-lg bg-neutral-50 px-3 py-2 text-sm"
                    >
                      <span className="min-w-0 flex-1 truncate font-medium text-neutral-900">
                        {proof.fileName}
                      </span>
                      <span className="text-xs text-neutral-400">
                        {new Date(proof.uploadedAt).toLocaleString("en-US")}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-semibold",
                          PROOF_STYLES[proof.status] ?? "bg-neutral-100 text-neutral-700",
                        )}
                      >
                        {proof.status.toLowerCase()}
                      </span>
                      {proof.rejectionReason && (
                        <span className="w-full text-xs text-rose-700">
                          “{proof.rejectionReason}”
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {showProofUpload && (
                <ProofUploadForm orderId={order.id} />
              )}
            </CardContent>
          </Card>

          {showCancel && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3">
              <p className="text-sm text-neutral-600">
                Changed your mind? You can cancel this unpaid order.
              </p>
              <CancelOrderButton orderId={order.id} />
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <TrackingTimeline order={order} />
            </CardContent>
          </Card>

          {order.fulfillmentStatus === "DELIVERED" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Camera className="size-5 text-neutral-400" aria-hidden /> Share your fit
                </CardTitle>
              </CardHeader>
              <CardContent>
                <PhotoUploadForm
                  orderId={order.id}
                  items={[
                    ...new Map(
                      order.items.map((item) => [item.productId, item.productName]),
                    ).entries(),
                  ].map(([productId, name]) => ({ productId, name }))}
                />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="size-5 text-neutral-400" aria-hidden /> Summary
              </CardTitle>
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

          <Link href={ROUTES.SHOP} className={buttonVariants({ variant: "outline", className: "w-full" })}>
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
