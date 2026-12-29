import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { CheckoutForm } from "@/features/checkout/components/checkout-form";
import { getCheckoutPageData } from "@/features/checkout/queries";
import { requireVerifiedUser } from "@/lib/auth";
import { ROUTES } from "@/lib/config/routes";

export const metadata: Metadata = { title: "Checkout" };

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const user = await requireVerifiedUser();
  const data = await getCheckoutPageData(user.id).catch((error) => {
    console.error("[checkout] page data failed:", error);
    return null;
  });

  if (!data || data.cart.items.length === 0) {
    redirect(ROUTES.CART);
  }

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-rose-700">
          <span aria-hidden className="h-px w-10 bg-gold" /> Almost yours
        </p>
        <h1 className="font-serif text-4xl font-medium tracking-tight text-neutral-950 sm:text-5xl">
          <em className="italic text-rose-700">Checkout</em>
        </h1>
        <p className="max-w-2xl text-neutral-500">
          Review your address and payment method, then place your order. Your items stay
          reserved for 15 minutes.
        </p>
      </div>

      <CheckoutForm
        addresses={data.addresses}
        paymentConfigurations={data.paymentConfigurations}
        items={data.cart.items}
        subtotal={data.cart.subtotal}
        bundleDiscountAmount={data.cart.bundleDiscount.totalDiscount}
        loyaltyPoints={data.loyaltyPoints}
      />
    </div>
  );
}
