import "server-only";

import { getUserAddresses } from "@/features/account/queries";
import { getLoyaltyBalance } from "@/features/loyalty/queries";
import { getCartDetails, type CartDetails } from "@/features/cart/queries";
import {
  getPaymentConfigurations,
  type PaymentConfigurationSummary,
} from "@/features/payments/queries";
import type { AddressSummary } from "@/features/account/schemas";

export interface CheckoutPageData {
  cart: CartDetails;
  addresses: AddressSummary[];
  paymentConfigurations: PaymentConfigurationSummary[];
  loyaltyPoints: number;
}

/** Everything the checkout page needs, loaded server-side in parallel. */
export async function getCheckoutPageData(userId: string): Promise<CheckoutPageData> {
  const [cart, addresses, paymentConfigurations, loyaltyPoints] = await Promise.all([
    getCartDetails(userId),
    getUserAddresses(userId),
    getPaymentConfigurations(),
    getLoyaltyBalance(userId),
  ]);
  return { cart, addresses, paymentConfigurations, loyaltyPoints };
}
