import { z } from "zod";

/** Cookie holding the active checkout-session id (reservation linkage). */
export const CHECKOUT_SESSION_COOKIE = "lwl-checkout-session";

/**
 * Place-order input. Money is NEVER taken from the client: `expectedTotalCents`
 * is only an integrity check (legacy pattern) - the server recomputes every
 * amount from DB prices, the coupon row and the flat-shipping policy.
 */
export const placeOrderSchema = z.object({
  addressId: z.string().min(1, "Please select a shipping address"),
  paymentMethod: z.enum(["CASH_APP", "PAYPAL"]),
  couponCode: z
    .string()
    .trim()
    .max(30)
    .transform((value) => (value ? value.toUpperCase() : undefined))
    .optional(),
  pointsToRedeem: z.number().int().min(0).max(1_000_000).optional().default(0),
  idempotencyKey: z.string().min(8, "Invalid checkout session").max(120),
  expectedTotalCents: z.number().int().min(0).max(100_000_000),
});

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;

export const validateCouponSchema = z.object({
  code: z.string().trim().min(1, "Enter a coupon code").max(30),
  subtotal: z.number().finite().min(0),
});

export type ValidateCouponInput = z.infer<typeof validateCouponSchema>;
