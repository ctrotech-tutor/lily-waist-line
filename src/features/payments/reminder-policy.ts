/**
 * Pure policy for unpaid-order payment reminder emails.
 *
 * Orders reserve stock for 24 hours (ORDER_PAYMENT_PROOF_WINDOW_MS in
 * inventory/policy). Manual payments mean some customers pay late or
 * forget, so the store sends up to two reminders before expiry:
 *   EARLY at 6h, FINAL at 20h (4 hours before the deadline).
 * An order with any payment proof already uploaded gets no reminder:
 * payment is with the team for verification, not outstanding.
 */

export const PAYMENT_REMINDER_EARLY_MS = 6 * 60 * 60 * 1000;
export const PAYMENT_REMINDER_FINAL_MS = 20 * 60 * 60 * 1000;

export type PaymentReminderStage = "EARLY" | "FINAL";

export interface ReminderOrderLike {
  createdAt: Date | string;
  paymentStatus: string;
  fulfillmentStatus: string;
  /** True when any payment proof exists (pending, verified, or rejected). */
  hasProof: boolean;
  paymentReminderEarlyAt?: Date | string | null;
  paymentReminderFinalAt?: Date | string | null;
}

/**
 * Which reminder (if any) is due for this order right now.
 * FINAL wins over EARLY: an order first seen after 20h goes straight
 * to the final reminder instead of the gentle one.
 */
export function decidePaymentReminder(
  order: ReminderOrderLike,
  now: Date = new Date(),
): PaymentReminderStage | null {
  if (order.paymentStatus !== "PENDING") return null;
  if (order.fulfillmentStatus !== "PENDING") return null;
  if (order.hasProof) return null;

  const created = order.createdAt instanceof Date ? order.createdAt : new Date(order.createdAt);
  if (Number.isNaN(created.getTime())) return null;
  const ageMs = now.getTime() - created.getTime();

  if (ageMs >= PAYMENT_REMINDER_FINAL_MS && !order.paymentReminderFinalAt) {
    return "FINAL";
  }
  if (ageMs >= PAYMENT_REMINDER_EARLY_MS && !order.paymentReminderEarlyAt && !order.paymentReminderFinalAt) {
    return "EARLY";
  }
  return null;
}
