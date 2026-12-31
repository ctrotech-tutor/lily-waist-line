import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Camera, ChevronLeft, Clock3, CreditCard, MapPin, Package, Route, UploadCloud } from "lucide-react";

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
  PENDING: "bg-amber-100 text-amber-950 ring-amber-300/70",
  VERIFIED: "bg-emerald-100 text-emerald-950 ring-emerald-300/70",
  REJECTED: "bg-rose-800 text-white ring-rose-900/40",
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
    <div className="space-y-8">
      <div>
        <Link
          href={ROUTES.ORDERS}
          className="inline-flex items-center gap-1 rounded-full border border-rose-700 bg-neutral-100 px-4 py-2 text-sm font-semibold text-rose-300 shadow-card transition-all duration-200 hover:-translate-y-px hover:bg-rose-900"
        >
          <ChevronLeft className="size-4" aria-hidden /> All orders
        </Link>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <h2 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">{order.orderNumber}</h2>
          <PaymentStatusBadge status={order.paymentStatus} />
          <FulfillmentStatusBadge status={order.fulfillmentStatus} />
        </div>
        <div className="mt-2">
          <OrderPlacedLine order={order} />
        </div>
      </div>

      {order.paymentStatus === "REJECTED" && (
        <div className="rounded-[1.5rem] border border-rose-700 bg-rose-900 px-5 py-4 text-sm font-medium leading-relaxed text-rose-950 shadow-sm">
          Your payment proof was rejected and this order was cancelled. Please place a new
          order when you’re ready. Contact support if you think this was a mistake.
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="border-rose-800/80 shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 tracking-tight">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300"><Package className="size-4.5" aria-hidden /></span> Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              <OrderItemsList order={order} />
            </CardContent>
          </Card>

          <Card className="border-rose-800/80 shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 tracking-tight">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300"><UploadCloud className="size-4.5" aria-hidden /></span> Payment proofs
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {proofs.length === 0 ? (
                <p className="rounded-2xl bg-cream px-4 py-3.5 text-sm text-neutral-600">No payment proofs uploaded yet.</p>
              ) : (
                <ul className="space-y-2">
                  {proofs.map((proof) => (
                    <li
                      key={proof.id}
                      className="flex flex-wrap items-center gap-3 rounded-2xl border border-rose-800 bg-blush/40 px-4 py-3 text-sm"
                    >
                      <span className="min-w-0 flex-1 truncate font-medium text-neutral-900">
                        {proof.fileName}
                      </span>
                      <span className="text-xs text-neutral-500">
                        {new Date(proof.uploadedAt).toLocaleString("en-US")}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-3 py-1 text-xs font-bold shadow-sm ring-1 ring-inset",
                          PROOF_STYLES[proof.status] ?? "bg-cream text-neutral-800 ring-neutral-300/80",
                        )}
                      >
                        {proof.status.toLowerCase()}
                      </span>
                      {proof.rejectionReason && (
                        <span className="w-full text-xs text-rose-400">
                          “{proof.rejectionReason}”
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {showProofUpload && (
                <>
                  <p className="flex items-center gap-2.5 rounded-2xl bg-blush/60 px-4 py-3 text-sm font-medium text-rose-950">
                    <Clock3 className="size-4 shrink-0" aria-hidden />
                    Upload by{" "}
                    {proofDeadline.toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}{" "}
                    to keep your items reserved.
                  </p>
                  <ProofUploadForm orderId={order.id} />
                </>
              )}
            </CardContent>
          </Card>

          {showCancel && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.5rem] border border-rose-800 bg-neutral-100 px-5 py-4 shadow-card">
              <p className="text-sm font-medium text-neutral-800">
                Changed your mind? You can cancel this unpaid order.
              </p>
              <CancelOrderButton orderId={order.id} />
            </div>
          )}
        </div>

        <div className="space-y-6">
          <Card className="border-rose-800/80 shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 tracking-tight"><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300"><Route className="size-4.5" aria-hidden /></span> Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <TrackingTimeline order={order} />
            </CardContent>
          </Card>

          {order.fulfillmentStatus === "DELIVERED" && (
            <Card className="border-rose-800/80 shadow-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 tracking-tight">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300"><Camera className="size-4.5" aria-hidden /></span> Share your fit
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

          <Card className="border-rose-800/80 shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 tracking-tight">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300"><CreditCard className="size-4.5" aria-hidden /></span> Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <OrderTotals order={order} />
            </CardContent>
          </Card>

          <Card className="border-rose-800/80 shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 tracking-tight">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-900 text-rose-300"><MapPin className="size-4.5" aria-hidden /></span> Shipping address
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ShippingAddressCard order={order} />
            </CardContent>
          </Card>

          <Link href={ROUTES.SHOP} className={buttonVariants({ variant: "outline", size: "lg", className: "w-full" })}>
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
