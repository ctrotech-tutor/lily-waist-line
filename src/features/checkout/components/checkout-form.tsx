"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { BadgePercent, Loader2, Lock, MapPin, Package, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { AddressForm } from "@/features/account/components/address-form";
import type { AddressSummary } from "@/features/account/schemas";
import type { CartItemSummary } from "@/features/cart/queries";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FormAlert } from "@/features/auth/components/form-field";
import {
  getAvailablePaymentMethods,
  getPaymentDestination,
  type PaymentConfigurationSummary,
  type SupportedPaymentMethod,
} from "@/features/payments/policy";
import { formatPrice } from "@/features/catalog/pricing";
import {
  computeLoyaltyRedemption,
  maxRedeemablePoints,
} from "@/features/loyalty/policy";
import { cn } from "@/lib/utils";

import { placeOrderAction, validateCouponAction } from "../actions";
import {
  computeOrderTotals,
  roundMoney,
  toCents,
  type CouponLike,
} from "../totals";

interface CheckoutFormProps {
  addresses: AddressSummary[];
  paymentConfigurations: PaymentConfigurationSummary[];
  items: CartItemSummary[];
  subtotal: number;
  bundleDiscountAmount: number;
  loyaltyPoints?: number;
}

const PAYMENT_LABELS: Record<SupportedPaymentMethod, string> = {
  CASH_APP: "Cash App",
  PAYPAL: "PayPal",
};

interface AppliedCoupon {
  code: string;
  coupon: CouponLike;
}

/**
 * Checkout review + place-order form. All money is recomputed server-side
 * at placement (expectedTotalCents is only an integrity check); the
 * preview here uses the shared pure totals module with DB prices.
 */
export function CheckoutForm({
  addresses,
  paymentConfigurations,
  items,
  subtotal,
  bundleDiscountAmount,
  loyaltyPoints = 0,
}: CheckoutFormProps) {
  const router = useRouter();

  const defaultAddress =
    addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;
  const [addressId, setAddressId] = React.useState<string>(defaultAddress?.id ?? "");
  const selectedAddress = addresses.find((a) => a.id === addressId) ?? null;

  const availableMethods = React.useMemo(
    () =>
      selectedAddress
        ? getAvailablePaymentMethods(selectedAddress.country, paymentConfigurations)
        : [],
    [selectedAddress, paymentConfigurations],
  );

  const [paymentMethod, setPaymentMethod] = React.useState<SupportedPaymentMethod | "">("");
  // Re-derive the selected method when the region-eligible set changes
  // (render-phase adjustment - React's recommended alternative to effects).
  const availableKey = availableMethods.join(",");
  const [prevAvailableKey, setPrevAvailableKey] = React.useState(availableKey);
  if (availableKey !== prevAvailableKey) {
    setPrevAvailableKey(availableKey);
    setPaymentMethod(availableMethods[0] ?? "");
  }

  const [couponInput, setCouponInput] = React.useState("");
  const [appliedCoupon, setAppliedCoupon] = React.useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = React.useState<string | null>(null);
  const [couponPending, setCouponPending] = React.useState(false);

  const [desiredPoints, setDesiredPoints] = React.useState(0);

  const baseTotals = React.useMemo(
    () =>
      computeOrderTotals(
        items.map((item) => ({ unitPrice: item.unitPrice, quantity: item.quantity })),
        appliedCoupon?.coupon ?? null,
        { bundleDiscountAmount },
      ),
    [items, appliedCoupon, bundleDiscountAmount],
  );

  const merchandiseRemaining = Math.max(
    0,
    baseTotals.subtotal - baseTotals.bundleDiscountAmount - baseTotals.discountAmount,
  );
  const maxPoints = maxRedeemablePoints(loyaltyPoints, merchandiseRemaining);
  const loyaltyRedemption = computeLoyaltyRedemption({
    balance: loyaltyPoints,
    requestedPoints: desiredPoints,
    merchandiseAmount: merchandiseRemaining,
  });

  const totals = React.useMemo(
    () =>
      computeOrderTotals(
        items.map((item) => ({ unitPrice: item.unitPrice, quantity: item.quantity })),
        appliedCoupon?.coupon ?? null,
        {
          bundleDiscountAmount,
          loyaltyDiscountAmount: loyaltyRedemption.discountAmount,
        },
      ),
    [items, appliedCoupon, bundleDiscountAmount, loyaltyRedemption.discountAmount],
  );

  const [serverError, setServerError] = React.useState<string | null>(null);
  const [placing, setPlacing] = React.useState(false);
  const idempotencyKeyRef = React.useRef<string>(crypto.randomUUID());

  const applyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) return;
    setCouponPending(true);
    setCouponError(null);
    try {
      const result = await validateCouponAction({ code, subtotal });
      if (!result.success) {
        setCouponError(result.error);
        return;
      }
      if (!result.data.eligible || !result.data.coupon) {
        setAppliedCoupon(null);
        setCouponError(result.data.message);
        return;
      }
      const coupon = result.data.coupon;
      setAppliedCoupon({
        code: coupon.code,
        coupon: {
          code: coupon.code,
          type: coupon.type,
          value: coupon.value,
          minSubtotal: coupon.minSubtotal,
          maxDiscount: coupon.maxDiscount,
          expiresAt: null,
          usageLimit: null,
          usedCount: 0,
          active: true,
        },
      });
      toast.success("Coupon applied.");
    } catch {
      setCouponError("We couldn't validate that code. Please try again.");
    } finally {
      setCouponPending(false);
    }
  };

  const handlePlaceOrder = async () => {
    setServerError(null);
    if (!addressId) {
      setServerError("Please select a shipping address.");
      return;
    }
    if (!paymentMethod) {
      setServerError("Please choose a payment method.");
      return;
    }
    setPlacing(true);
    try {
      const result = await placeOrderAction({
        addressId,
        paymentMethod: paymentMethod as SupportedPaymentMethod,
        couponCode: appliedCoupon?.code,
        pointsToRedeem: loyaltyRedemption.pointsUsed,
        idempotencyKey: idempotencyKeyRef.current,
        expectedTotalCents: toCents(totals.total),
      });
      if (!result.success) {
        setServerError(result.error);
        // Totals may have changed server-side - fresh idempotency key + data.
        idempotencyKeyRef.current = crypto.randomUUID();
        router.refresh();
        return;
      }
      toast.success(`Order ${result.data.orderNumber} placed.`);
      router.push(`/order/confirmation/${result.data.orderId}`);
    } catch {
      setServerError("Something went wrong while placing your order. Please try again.");
    } finally {
      setPlacing(false);
    }
  };

  if (addresses.length === 0) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="size-5 text-rose-400" aria-hidden />
              Add a shipping address to continue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <AddressForm onDone={() => router.refresh()} />
          </CardContent>
        </Card>
        <OrderSummaryCard items={items} subtotal={subtotal} totals={null} />
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handlePlaceOrder();
      }}
      className="grid gap-6 lg:grid-cols-[1fr_380px]"
    >
      <div className="space-y-6">
        {serverError && <FormAlert tone="error" message={serverError} />}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="size-5 text-rose-400" aria-hidden />
              Shipping address
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {addresses.map((address) => {
              const selected = address.id === addressId;
              return (
                <label
                  key={address.id}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors",
                    selected
                      ? "border-rose-400 bg-rose-900/60 ring-1 ring-rose-400"
                      : "border-neutral-200 bg-neutral-100 hover:border-neutral-400",
                  )}
                >
                  <input
                    type="radio"
                    name="shipping-address"
                    value={address.id}
                    checked={selected}
                    onChange={() => setAddressId(address.id)}
                    className="mt-1 size-4 accent-rose-700"
                  />
                  <span className="text-sm leading-relaxed text-neutral-700">
                    <span className="block font-medium text-neutral-950">
                      {address.firstName} {address.lastName}
                      {address.label && (
                        <span className="ml-2 rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600">
                          {address.label}
                        </span>
                      )}
                      {address.isDefault && (
                        <span className="ml-2 rounded-full bg-rose-700 px-2 py-0.5 text-xs font-medium text-white">
                          Default
                        </span>
                      )}
                    </span>
                    <span className="block">
                      {address.addressLine1}
                      {address.addressLine2 ? `, ${address.addressLine2}` : ""}
                    </span>
                    <span className="block">
                      {address.city}, {address.state} {address.postalCode}, {address.country}
                    </span>
                  </span>
                </label>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="size-5 text-rose-400" aria-hidden />
              Payment method
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {paymentConfigurations.map((config) => {
              const available = availableMethods.includes(config.paymentMethod);
              const destination = getPaymentDestination(
                config.paymentMethod,
                config,
                totals.total,
              );
              const selected = paymentMethod === config.paymentMethod;
              const reason = !config.enabled
                ? "Currently unavailable"
                : !available
                  ? config.paymentMethod === "CASH_APP"
                    ? "Available for US addresses"
                    : "Available for non-US addresses"
                  : !destination
                    ? "No recipient configured"
                    : null;

              return (
                <label
                  key={config.paymentMethod}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-4",
                    reason
                      ? "cursor-not-allowed border-neutral-200 bg-neutral-50 opacity-60"
                      : "cursor-pointer transition-colors",
                    selected && !reason && "border-rose-400 bg-rose-900/60 ring-1 ring-rose-400",
                    !selected && !reason && "border-neutral-200 bg-neutral-100 hover:border-neutral-400",
                  )}
                >
                  <input
                    type="radio"
                    name="payment-method"
                    value={config.paymentMethod}
                    checked={selected}
                    disabled={Boolean(reason)}
                    onChange={() => setPaymentMethod(config.paymentMethod)}
                    className="mt-1 size-4 accent-rose-700"
                  />
                  <span className="text-sm">
                    <span className="block font-medium text-neutral-950">
                      {PAYMENT_LABELS[config.paymentMethod]}
                    </span>
                    {reason ? (
                      <span className="text-neutral-500">{reason}</span>
                    ) : (
                      <span className="text-neutral-500">
                        Send payment to{" "}
                        <span className="font-medium text-neutral-800">{destination?.recipient}</span>{" "}
                        after placing your order. We&apos;ll show you the exact amount and payment link.
                      </span>
                    )}
                  </span>
                </label>
              );
            })}
            {paymentConfigurations.length === 0 && (
              <p className="text-sm text-neutral-500">
                No payment methods are configured right now. Please contact support.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BadgePercent className="size-5 text-rose-400" aria-hidden />
              Coupon code
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {appliedCoupon ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-900">
                  {appliedCoupon.code} applied
                </span>
                <button
                  type="button"
                  onClick={() => setAppliedCoupon(null)}
                  className="text-sm font-medium text-neutral-500 underline-offset-4 hover:underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <Input
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter code"
                    aria-label="Coupon code"
                    className="max-w-xs uppercase"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={applyCoupon}
                    disabled={couponPending || !couponInput.trim()}
                  >
                    {couponPending && <Loader2 className="animate-spin" aria-hidden />}
                    Apply
                  </Button>
                </div>
                {couponError && (
                  <p className="text-sm text-rose-400" role="alert">{couponError}</p>
                )}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="size-5 text-rose-400" aria-hidden />
              Loyalty points
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm leading-relaxed text-neutral-600">
              Balance: <span className="font-medium text-neutral-950">{loyaltyPoints.toLocaleString()} points</span>.
              Every 100 points takes $1.00 off your merchandise. Points never cover shipping.
            </p>
            {loyaltyPoints > 0 ? (
              <>
                <div className="flex flex-wrap gap-2">
                  <Input
                    type="number"
                    min={0}
                    max={loyaltyPoints}
                    step={1}
                    value={desiredPoints === 0 ? "" : desiredPoints}
                    onChange={(e) => {
                      const next = Math.floor(Number(e.target.value) || 0);
                      setDesiredPoints(Math.max(0, Math.min(loyaltyPoints, next)));
                    }}
                    placeholder="Points to use"
                    aria-label="Loyalty points to use"
                    className="max-w-44"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDesiredPoints(maxPoints)}
                    disabled={maxPoints === 0}
                  >
                    Use max
                  </Button>
                  {desiredPoints > 0 && (
                    <Button type="button" variant="ghost" onClick={() => setDesiredPoints(0)}>
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-sm text-neutral-500">
                  {loyaltyRedemption.pointsUsed > 0 ? (
                    <>
                      Using <span className="font-medium text-neutral-900">{loyaltyRedemption.pointsUsed.toLocaleString()} points</span>{" "}
                      for <span className="font-medium text-emerald-700">−{formatPrice(loyaltyRedemption.discountAmount)}</span> off merchandise.
                    </>
                  ) : (
                    <>You can use up to {maxPoints.toLocaleString()} points on this order.</>
                  )}
                </p>
              </>
            ) : (
              <p className="text-sm text-neutral-500">
                You earn 1 point for every $1 on paid orders. Your points will show here after your first paid order.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
        <OrderSummaryCard items={items} subtotal={subtotal} totals={totals} loyaltyPointsRedeemed={loyaltyRedemption.pointsUsed} />
        <Button type="submit" size="lg" className="w-full" disabled={placing || !paymentMethod || !addressId}>
          {placing && <Loader2 className="animate-spin" aria-hidden />}
          {placing ? "Placing order…" : "Place order"}
        </Button>
        <p className="text-center text-xs leading-relaxed text-neutral-500">
          Your items are reserved while you check out. You&apos;ll get payment
          instructions on the next screen.
        </p>
      </div>
    </form>
  );
}

function OrderSummaryCard({
  items,
  subtotal,
  totals,
  loyaltyPointsRedeemed = 0,
}: {
  items: CartItemSummary[];
  subtotal: number;
  totals: ReturnType<typeof computeOrderTotals> | null;
  loyaltyPointsRedeemed?: number;
}) {
  const previewTotals =
    totals ??
    {
      subtotal: roundMoney(subtotal),
      discountAmount: 0,
      bundleDiscountAmount: 0,
      loyaltyDiscountAmount: 0,
      shippingFee: 10,
      taxAmount: 0,
      total: roundMoney(subtotal + 10),
    };

  return (
    <Card className="brand-sheen shadow-soft">
      <CardHeader>
        <CardTitle>Order summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="divide-y divide-neutral-100">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-2.5">
              <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-blush shadow-card">
                {item.product.imageUrl ? (
                  <Image src={item.product.imageUrl} alt="" fill sizes="48px" className="object-cover" />
                ) : (
                  <span className="flex size-full items-center justify-center text-neutral-500">
                    <Package className="size-5" aria-hidden />
                  </span>
                )}
                <span className="absolute right-0.5 top-0.5 rounded-full bg-rose-800/90 px-1.5 text-[10px] font-bold text-rose-50">
                  {item.quantity}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-neutral-950">
                  {item.product.name}
                </span>
                <span className="block text-xs text-neutral-500">
                  {item.variant.size} · {item.variant.compressionLevel}
                  {item.variant.color ? ` · ${item.variant.color}` : ""}
                </span>
              </span>
              <span className="text-sm font-medium text-neutral-950">
                {formatPrice(item.lineTotal)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="space-y-1.5 border-t border-neutral-100 pt-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-neutral-500">Subtotal</dt>
            <dd className="font-medium">{formatPrice(previewTotals.subtotal)}</dd>
          </div>
          {previewTotals.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <dt>Coupon discount</dt>
              <dd className="font-medium">−{formatPrice(previewTotals.discountAmount)}</dd>
            </div>
          )}
          {previewTotals.bundleDiscountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <dt>Bundle savings</dt>
              <dd className="font-medium">−{formatPrice(previewTotals.bundleDiscountAmount)}</dd>
            </div>
          )}
          {previewTotals.loyaltyDiscountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <dt>Loyalty points{loyaltyPointsRedeemed > 0 ? ` (${loyaltyPointsRedeemed.toLocaleString()} pts)` : ""}</dt>
              <dd className="font-medium">−{formatPrice(previewTotals.loyaltyDiscountAmount)}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-neutral-500">Shipping</dt>
            <dd className="font-medium">
              {previewTotals.shippingFee === 0 ? "Free" : formatPrice(previewTotals.shippingFee)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-neutral-100 pt-2 text-base">
            <dt className="font-semibold text-neutral-950">Total</dt>
            <dd className="font-semibold text-neutral-950">{formatPrice(previewTotals.total)}</dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
