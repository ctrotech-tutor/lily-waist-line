import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/orders/export - CSV download of all orders (newest
 * first, capped at 2,000 rows). Admin-only; guarded via the standard
 * session + role check.
 */
export async function GET() {
  const user = await getCurrentUser().catch(() => null);
  if (!user || user.role !== "ADMIN") {
    return Response.json({ error: "Admin access required." }, { status: 403 });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = prisma as any;
  const rows = await db.order.findMany({
    include: {
      user: { select: { fullName: true, email: true } },
      orderItems: { select: { productNameSnapshot: true, quantity: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 2000,
  });

  const escape = (value: unknown): string => {
    const text = value === null || value === undefined ? "" : String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };

  const header = [
    "orderNumber", "createdAt", "customerName", "customerEmail",
    "paymentStatus", "fulfillmentStatus", "paymentMethod",
    "items", "subtotal", "discount", "shipping", "total", "currency",
  ].join(",");

  const lines = rows.map((order: Record<string, unknown>) => {
    const customer = (order.user as Record<string, unknown> | undefined) ?? {};
    const items = ((order.orderItems as Array<Record<string, unknown>> | undefined) ?? [])
      .map((item) => `${String(item.productNameSnapshot)} x${String(item.quantity)}`)
      .join("; ");
    return [
      order.orderNumber,
      order.createdAt instanceof Date
        ? order.createdAt.toISOString()
        : String(order.createdAt),
      customer.fullName,
      customer.email,
      order.paymentStatus,
      order.fulfillmentStatus,
      order.paymentMethod,
      items,
      order.subtotal,
      order.discountAmount,
      order.shippingFee,
      order.total,
      order.currency,
    ]
      .map(escape)
      .join(",");
  });

  const csv = [header, ...lines].join("\n");
  const stamp = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${stamp}.csv"`,
    },
  });
}
