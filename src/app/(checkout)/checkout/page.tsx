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
      <div className="space-y-2">
        <h1 className="font-serif text-3xl tracking-tight text-neutral-950 sm:text-4xl">Checkout</h1>
        <p className="text-sm text-neutral-500">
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
