import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Clock3, ExternalLink, ImageIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPrice, moneyToNumber } from "@/features/catalog/pricing";
import { getOrderPaymentProofs } from "@/features/payments/queries";
import { ProofUploadForm } from "@/features/payments/components/proof-upload-form";
import { ORDER_PAYMENT_PROOF_WINDOW_MS } from "@/features/inventory/policy";
import { WhatHappensNext } from "@/features/orders/components/what-happens-next";
import { requireUser } from "@/lib/auth";
import prisma from "@/lib/db/prisma";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Order confirmation" };

export const dynamic = "force-dynamic";

type Row = Record<string, unknown>;

const PAYMENT_STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-900",
  PAID: "bg-emerald-100 text-emerald-900",
  REJECTED: "bg-rose-700 text-white",
};

const PROOF_STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-900",
  VERIFIED: "bg-emerald-100 text-emerald-900",
  REJECTED: "bg-rose-100 text-rose-900",
};

interface ConfirmationPageProps {
  params: Promise<{ id: string }>;
}

export default async function OrderConfirmationPage({ params }: ConfirmationPageProps) {
  const { id } = await params;
  const user = await requireUser();

  const order = (await prisma.order.findUnique({
    where: { id },
    include: { orderItems: true },
  })) as unknown as Row | null;

  if (!order || (order.userId !== user.id && user.role !== "ADMIN")) {
    notFound();
  }

  const proofs = await getOrderPaymentProofs(String(order.id)).catch(() => []);
  const items = (order.orderItems as Row[] | undefined) ?? [];
  const total = moneyToNumber(order.total);
  const paymentStatus = String(order.paymentStatus);
  const createdAt =
    order.createdAt instanceof Date ? order.createdAt : new Date(String(order.createdAt));
  const proofDeadline = new Date(createdAt.getTime() + ORDER_PAYMENT_PROOF_WINDOW_MS);
  const isPaypal = order.paymentMethod === "PAYPAL";

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="space-y-3 text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-gold-soft/50 text-rose-800 ring-1 ring-gold-soft">
          <BadgeCheck className="size-9" aria-hidden />
        </span>
        <h1 className="font-serif text-4xl font-medium tracking-tight text-neutral-950 sm:text-5xl">
          Order placed. <em className="italic text-rose-700">Thank you!</em>
        </h1>
        <p className="text-sm text-neutral-500">
          Order <span className="font-semibold text-neutral-900">{String(order.orderNumber)}</span>{" "}
          ·{" "}
          <span
            className={cn(
              "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
              PAYMENT_STATUS_STYLES[paymentStatus] ?? "bg-neutral-100 text-neutral-700",
            )}
          >
            Payment {paymentStatus.toLowerCase()}
          </span>
        </p>
      </div>

      {paymentStatus !== "PAID" && (
        <Card className="brand-sheen border-rose-200/80 shadow-soft">
          <CardHeader>
            <CardTitle>Complete your payment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm leading-relaxed text-neutral-700">
            <p>
              Send <span className="font-semibold text-neutral-950">{formatPrice(total)}</span>{" "}
              via {isPaypal ? "PayPal" : "Cash App"} to:
            </p>
            <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-cream px-4 py-3 ring-1 ring-neutral-200/80">
              <span className="text-base font-semibold text-neutral-950">
                {String(order.paymentRecipient ?? "Not provided")}
              </span>
              {order.paymentUrl ? (
                <a
                  href={String(order.paymentUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-rose-700 underline-offset-4 hover:underline"
                >
                  Open {isPaypal ? "PayPal" : "Cash App"} <ExternalLink className="size-3.5" aria-hidden />
                </a>
              ) : null}
            </div>
            <p className="flex items-start gap-2 text-neutral-500">
              <Clock3 className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                Upload your payment proof by{" "}
                <span className="font-medium text-neutral-800">
                  {proofDeadline.toLocaleString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>{" "}
                so we can verify and ship your order.
              </span>
            </p>
          </CardContent>
        </Card>
      )}

      <WhatHappensNext isPaid={paymentStatus === "PAID"} proofUploaded={proofs.length > 0} />

      <Card>
        <CardHeader>
          <CardTitle>Order summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="divide-y divide-neutral-100">
            {items.map((item) => (
              <li key={String(item.id)} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span>
                  <span className="font-medium text-neutral-950">
                    {String(item.productNameSnapshot)}
                  </span>{" "}
                  <span className="text-neutral-500">
                    · {String(item.variantSizeSnapshot)} · {String(item.variantCompressionLevelSnapshot)}
                    {item.variantColorSnapshot ? ` · ${String(item.variantColorSnapshot)}` : ""} ×{" "}
                    {Number(item.quantity)}
                  </span>
                </span>
                <span className="font-medium text-neutral-950">
                  {formatPrice(moneyToNumber(item.unitPrice) * Number(item.quantity))}
                </span>
              </li>
            ))}
          </ul>
          <dl className="space-y-1.5 border-t border-neutral-100 pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Subtotal</dt>
              <dd>{formatPrice(moneyToNumber(order.subtotal))}</dd>
            </div>
            {moneyToNumber(order.discountAmount) > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Discount{order.couponCode ? ` (${String(order.couponCode)})` : ""}</dt>
                <dd>−{formatPrice(moneyToNumber(order.discountAmount))}</dd>
              </div>
            )}
            {moneyToNumber(order.bundleDiscountAmount) > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Bundle savings</dt>
                <dd>−{formatPrice(moneyToNumber(order.bundleDiscountAmount))}</dd>
              </div>
            )}
            {moneyToNumber(order.loyaltyDiscountAmount) > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>
                  Loyalty points
                  {Number(order.loyaltyPointsRedeemed ?? 0) > 0
                    ? ` (${Number(order.loyaltyPointsRedeemed).toLocaleString()} pts)`
                    : ""}
                </dt>
                <dd>−{formatPrice(moneyToNumber(order.loyaltyDiscountAmount))}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-neutral-500">Shipping</dt>
              <dd>{formatPrice(moneyToNumber(order.shippingFee))}</dd>
            </div>
            <div className="flex justify-between border-t border-neutral-100 pt-2 text-base">
              <dt className="font-semibold text-neutral-950">Total</dt>
              <dd className="font-semibold text-neutral-950">{formatPrice(total)}</dd>
            </div>
          </dl>
          <p className="text-xs leading-relaxed text-neutral-400">
            Shipping to {String(order.shippingFirstName)} {String(order.shippingLastName)},{" "}
            {String(order.shippingAddressLine1)}, {String(order.shippingCity)},{" "}
            {String(order.shippingState)} {String(order.shippingPostalCode)},{" "}
            {String(order.shippingCountry)}
          </p>
        </CardContent>
      </Card>

      {paymentStatus !== "PAID" && (
        <Card>
          <CardHeader>
            <CardTitle>Upload payment proof</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <ProofUploadForm orderId={String(order.id)} />

            {proofs.length > 0 && (
              <div className="space-y-3 border-t border-neutral-100 pt-4">
                <h3 className="text-sm font-medium text-neutral-900">Your uploads</h3>
                <ul className="space-y-2">
                  {proofs.map((proof) => (
                    <li
                      key={proof.id}
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 px-4 py-3 text-sm"
                    >
                      <ImageIcon className="size-4 shrink-0 text-neutral-400" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-neutral-900">
                          {proof.fileName}
                        </span>
                        <span className="text-xs text-neutral-500">
                          {new Date(proof.uploadedAt).toLocaleString("en-US")}
                          {proof.transactionRef ? ` · Ref ${proof.transactionRef}` : ""}
                          {proof.rejectionReason ? ` · “${proof.rejectionReason}”` : ""}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                          PROOF_STATUS_STYLES[proof.status] ?? "bg-neutral-100 text-neutral-700",
                        )}
                      >
                        {proof.status.toLowerCase()}
                      </span>
                      {proof.signedUrl && (
                        <a
                          href={proof.signedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-rose-700 underline-offset-4 hover:underline"
                        >
                          View
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        <Link href={ROUTES.ORDERS} className={buttonVariants({ variant: "outline", size: "lg" })}>
          View my orders
        </Link>
        <Link href={ROUTES.SHOP} className={buttonVariants({ size: "lg" })}>
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
