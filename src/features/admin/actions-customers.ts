"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { adjustUserPoints } from "@/features/loyalty/service";
import { ROUTE_BUILDERS, ROUTES } from "@/lib/config/routes";
import prisma from "@/lib/db/prisma";
import { ActionError, ERROR_CODES, withAdminAction } from "@/lib/security";

const adjustCustomerPointsSchema = z.object({
  userId: z.string().min(1, "Customer is required"),
  delta: z
    .number()
    .int("Points must be a whole number")
    .min(-100000, "Adjustment is too large")
    .max(100000, "Adjustment is too large")
    .refine((value) => value !== 0, "Enter a point adjustment other than zero"),
  note: z.string().trim().max(240).optional(),
});

export type AdjustCustomerPointsInput = z.infer<typeof adjustCustomerPointsSchema>;

/** Add or remove loyalty points for one customer, with an audit trail. */
export async function adjustCustomerPointsAction(input: AdjustCustomerPointsInput) {
  return withAdminAction(
    {
      schema: adjustCustomerPointsSchema,
      data: input,
      audit: {
        action: "customers.loyalty.adjust",
        entity: "User",
        entityId: input.userId,
      },
    },
    async (_ctx, data) => {
      const customer = (await prisma.user.findUnique({
        where: { id: data.userId },
        select: { id: true, role: true, deletedAt: true, loyaltyPoints: true },
      })) as unknown as {
        id: string;
        role: string;
        deletedAt: string | Date | null;
        loyaltyPoints: number;
      } | null;

      if (!customer || customer.deletedAt || customer.role !== "CUSTOMER") {
        throw new ActionError(ERROR_CODES.NOT_FOUND, "Customer not found.");
      }

      const balance = await adjustUserPoints({
        userId: data.userId,
        delta: data.delta,
        note: data.note?.trim() ? data.note.trim() : "Adjusted by the Lily Waist Line team",
      });

      revalidatePath(ROUTES.ADMIN_CUSTOMERS);
      revalidatePath(ROUTE_BUILDERS.adminCustomer(data.userId));
      revalidatePath(ROUTES.LOYALTY);

      return {
        userId: data.userId,
        delta: data.delta,
        previousBalance: Math.max(0, Math.floor(Number(customer.loyaltyPoints ?? 0))),
        balance,
      };
    },
  );
}
