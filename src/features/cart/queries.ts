import "server-only";

import prisma from "@/lib/db/prisma";

/** Total units in the user's cart (header badge). 0 when signed out. */
export async function getCartCount(userId: string | null | undefined): Promise<number> {
  if (!userId) return 0;
  const count = (await prisma.cartItem.count({
    where: { userId },
  })) as unknown as number;
  return Number(count ?? 0);
}
