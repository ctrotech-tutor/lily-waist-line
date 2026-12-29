import { z } from "zod";

/**
 * Admin payment-verification input (used by Phase 6/7 admin actions).
 * Ported from legacy lib/validators/admin/verify-payment.ts.
 */
export const verifyPaymentSchema = z
  .object({
    orderId: z.string().min(1, "Order ID is required"),
    /** Optional: verify one specific proof; omitted = latest pending proof(s). */
    proofId: z.string().min(1).optional(),
    action: z.enum(["APPROVE", "REJECT"]),
    reason: z.string().trim().max(500).optional(),
  })
  .superRefine((data, context) => {
    if (data.action === "REJECT" && !data.reason) {
      context.addIssue({
        code: "custom",
        message: "Provide a clear reason before rejecting this payment proof",
        path: ["reason"],
      });
    }
  });

export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
