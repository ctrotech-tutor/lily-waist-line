import "server-only";

import prisma from "@/lib/db/prisma";

type Row = Record<string, unknown>;

export interface LoyaltyTransactionSummary {
  id: string;
  type: string;
  points: number;
  balanceAfter: number;
  note: string | null;
  createdAt: string;
}

export interface LoyaltySummary {
  balance: number;
  referralCode: string | null;
  friendsJoined: number;
  referralBonusEarned: number;
  transactions: LoyaltyTransactionSummary[];
}

export async function getLoyaltyBalance(userId: string): Promise<number> {
  try {
    const user = (await prisma.user.findUnique({
      where: { id: userId },
      select: { loyaltyPoints: true },
    })) as { loyaltyPoints: number } | null;
    return Math.max(0, Math.floor(Number(user?.loyaltyPoints ?? 0)));
  } catch {
    return 0;
  }
}

const EMPTY: LoyaltySummary = {
  balance: 0,
  referralCode: null,
  friendsJoined: 0,
  referralBonusEarned: 0,
  transactions: [],
};

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return value === null || value === undefined ? "" : String(value);
}

/** Account-page loyalty snapshot: balance, referral stats, recent activity. */
export async function getLoyaltySummary(userId: string): Promise<LoyaltySummary> {
  try {
    const [user, friendsJoined, bonusAgg, rows] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { loyaltyPoints: true, referralCode: true },
      }) as unknown as Promise<{ loyaltyPoints: number; referralCode: string | null } | null>,
      prisma.user.count({ where: { referredByUserId: userId } }) as unknown as Promise<number>,
      prisma.loyaltyTransaction.aggregate({
        where: { userId, type: "REFERRAL_BONUS" },
        _sum: { points: true },
      }) as unknown as Promise<{ _sum: { points: number | null } }>,
      prisma.loyaltyTransaction.findMany({
        where: { userId },
        select: {
          id: true,
          type: true,
          points: true,
          balanceAfter: true,
          note: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 15,
      }) as unknown as Promise<Row[]>,
    ]);

    if (!user) return EMPTY;
    return {
      balance: Number(user.loyaltyPoints ?? 0),
      referralCode: user.referralCode,
      friendsJoined,
      referralBonusEarned: Number(bonusAgg._sum.points ?? 0),
      transactions: rows.map((row) => ({
        id: String(row.id),
        type: String(row.type ?? ""),
        points: Number(row.points ?? 0),
        balanceAfter: Number(row.balanceAfter ?? 0),
        note: (row.note as string | null) ?? null,
        createdAt: iso(row.createdAt),
      })),
    };
  } catch {
    return EMPTY;
  }
}
