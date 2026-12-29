import "server-only";

import { ORDER_PAYMENT_PROOF_WINDOW_MS } from "@/features/inventory/policy";
import prisma from "@/lib/db/prisma";

export type ActionQueueSeverity = "urgent" | "attention" | "info";

export interface ActionQueueItem {
  id: string;
  title: string;
  description: string;
  count: number;
  href: string;
  severity: ActionQueueSeverity;
  oldestAt: string | null;
  ageLabel: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function dateValue(value: unknown): Date | null {
  if (!value) return null;
  const parsed = value instanceof Date ? value : new Date(String(value));
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}

function ageLabel(date: Date | null, now: Date): string {
  if (!date) return "No waiting items";
  const mins = Math.max(0, Math.floor((now.getTime() - date.getTime()) / 60000));
  if (mins < 60) return `${mins}m waiting`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h waiting`;
  return `${Math.floor(hours / 24)}d waiting`;
}

type Row = Record<string, unknown>;

/**
 * Single oldest-first work queue for the thing that needs admin action
 * next. Every query is deliberately fail-soft: a missing table or clock
 * problem degrades to an empty queue instead of breaking the dashboard.
 */
export async function getAdminActionQueue(now: Date = new Date()): Promise<ActionQueueItem[]> {
  const items: ActionQueueItem[] = [];
  const expiringFrom = new Date(now.getTime() - ORDER_PAYMENT_PROOF_WINDOW_MS);
  const expiringBefore = new Date(expiringFrom.getTime() + 60 * 60 * 1000);
  const staleProofBefore = new Date(now.getTime() - DAY_MS);

  const add = (item: {
    id: string;
    title: string;
    description: string;
    count: number;
    href: string;
    severity: ActionQueueSeverity;
    oldestAt: Date | null;
  }) => {
    items.push({
      id: item.id,
      title: item.title,
      description: item.description,
      count: item.count,
      href: item.href,
      severity: item.severity,
      oldestAt: item.oldestAt ? item.oldestAt.toISOString() : null,
      ageLabel: ageLabel(item.oldestAt, now),
    });
  };

  try {
    const proofs = (await prisma.paymentProof.findMany({
      where: { status: "PENDING" },
      select: { uploadedAt: true },
      orderBy: { uploadedAt: "asc" },
      take: 1,
    })) as unknown as Row[];
    const proofCount = (await prisma.paymentProof.count({
      where: { status: "PENDING" },
    })) as unknown as number;
    if (proofCount > 0) {
      const oldest = dateValue(proofs[0]?.uploadedAt);
      const urgent = oldest !== null && oldest <= staleProofBefore;
      add({
        id: "payment-proofs",
        title: "Review payment proofs",
        description: urgent
          ? "A proof has waited more than a day. Verify or reject it so the customer is not left guessing."
          : "Verify or reject uploaded Cash App and PayPal proofs.",
        count: proofCount,
        href: "/admin/orders",
        severity: urgent ? "urgent" : "attention",
        oldestAt: oldest,
      });
    }
  } catch {
    // Fail soft.
  }

  try {
    const [rows, paidProcessingRows] = await Promise.all([
      prisma.order.findMany({
        where: {
          paymentStatus: "PENDING",
          fulfillmentStatus: "PENDING",
          createdAt: { gt: expiringFrom, lte: expiringBefore },
        },
        select: { id: true, createdAt: true, paymentProofs: { select: { status: true } } },
        orderBy: { createdAt: "asc" },
      }) as unknown as Promise<Row[]>,
      prisma.order.findMany({
        where: { paymentStatus: "PAID", fulfillmentStatus: "PROCESSING" },
        select: { createdAt: true, paidAt: true },
        orderBy: { createdAt: "asc" },
        take: 1,
      }) as unknown as Promise<Row[]>,
    ]);

    const expiring = rows.filter((row) => {
      const proofs = (row.paymentProofs as Row[] | undefined) ?? [];
      return !proofs.some((proof) => proof.status === "PENDING" || proof.status === "VERIFIED");
    });
    if (expiring.length > 0) {
      add({
        id: "expiring-unpaid",
        title: "Expiring unpaid orders",
        description: "These orders leave the 24 hour payment window within the next hour.",
        count: expiring.length,
        href: "/admin/orders?paymentStatus=PENDING",
        severity: "urgent",
        oldestAt: dateValue(expiring[0].createdAt),
      });
    }

    const processingCount = (await prisma.order.count({
      where: { paymentStatus: "PAID", fulfillmentStatus: "PROCESSING" },
    })) as unknown as number;
    if (processingCount > 0) {
      add({
        id: "paid-processing",
        title: "Pack paid orders",
        description: "Paid orders are waiting for shipment or delivery updates.",
        count: processingCount,
        href: "/admin/orders?fulfillmentStatus=PROCESSING",
        severity: "attention",
        oldestAt: dateValue(paidProcessingRows[0]?.paidAt) ?? dateValue(paidProcessingRows[0]?.createdAt),
      });
    }
  } catch {
    // Fail soft.
  }

  try {
    const [lowCount, stockRows] = await Promise.all([
      prisma.productVariant.count({
        where: { deletedAt: null, stockQuantity: { gt: 0, lte: 5 } },
      }) as unknown as Promise<number>,
      prisma.productVariant.findMany({
        where: { deletedAt: null, stockQuantity: 0 },
        select: { updatedAt: true },
        orderBy: { updatedAt: "asc" },
        take: 1,
      }) as unknown as Promise<Row[]>,
    ]);
    if (lowCount > 0) {
      add({
        id: "low-stock",
        title: "Restock low variants",
        description: "Variants at five units or fewer can sell out before the next restock.",
        count: lowCount,
        href: "/admin/products",
        severity: "attention",
        oldestAt: dateValue(stockRows[0]?.updatedAt),
      });
    }
  } catch {
    // Fail soft.
  }

  try {
    const [photoRows, hiddenReviews] = await Promise.all([
      prisma.customerPhoto.findMany({
        where: { isPublished: false },
        select: { createdAt: true },
        orderBy: { createdAt: "asc" },
        take: 1,
      }) as unknown as Promise<Row[]>,
      prisma.review.count({ where: { isPublished: false } }) as unknown as Promise<number>,
    ]);
    const photoCount = (await prisma.customerPhoto.count({
      where: { isPublished: false },
    })) as unknown as number;
    if (photoCount > 0) {
      add({
        id: "photo-moderation",
        title: "Moderate customer photos",
        description: "Unpublished fit photos are waiting for approval or rejection.",
        count: photoCount,
        href: "/admin/photos",
        severity: "info",
        oldestAt: dateValue(photoRows[0]?.createdAt),
      });
    }
    if (hiddenReviews > 0) {
      add({
        id: "hidden-reviews",
        title: "Check hidden reviews",
        description: "Reviews not shown on product pages may need republishing or moderator action.",
        count: hiddenReviews,
        href: "/admin/reviews",
        severity: "info",
        oldestAt: null,
      });
    }
  } catch {
    // Fail soft.
  }

  try {
    const [rows, signupCount] = await Promise.all([
      prisma.stockNotification.findMany({
        where: { notifiedAt: null },
        select: { createdAt: true },
        orderBy: { createdAt: "asc" },
        take: 1,
      }) as unknown as Promise<Row[]>,
      prisma.stockNotification.count({ where: { notifiedAt: null } }) as unknown as Promise<number>,
    ]);
    if (signupCount > 0) {
      add({
        id: "back-in-stock",
        title: "Back-in-stock signups",
        description:
          "Customers are waiting for restock alerts. The daily sweep emails eligible signups automatically.",
        count: signupCount,
        href: "/admin/analytics",
        severity: "info",
        oldestAt: dateValue(rows[0]?.createdAt),
      });
    }
  } catch {
    // Fail soft.
  }

  try {
    // Tier 5 health alerts fail soft until migration 0007 is present.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;
    const failedSince = new Date(now.getTime() - 2 * DAY_MS);
    const [failedRuns, latestFailedRun] = await Promise.all([
      db.automationRun.count({
        where: { status: "FAILED", createdAt: { gte: failedSince } },
      }) as Promise<number>,
      db.automationRun.findMany({
        where: { status: "FAILED" },
        select: { jobName: true, startedAt: true, errorMessage: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      }) as Promise<Row[]>,
    ]);
    if (Number(failedRuns) > 0) {
      add({
        id: "automation-failures",
        title: "Check failed automations",
        description: String(latestFailedRun[0]?.jobName ?? "Automation") +
          " failed recently. Open analytics health for the run details.",
        count: Number(failedRuns),
        href: "/admin/analytics",
        severity: "urgent",
        oldestAt: dateValue(latestFailedRun[0]?.startedAt),
      });
    }
  } catch {
    // Fail soft during rollout.
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;
    const failedSince = new Date(now.getTime() - DAY_MS);
    const [failedCount, latestFailure] = await Promise.all([
      db.emailDeliveryLog.count({
        where: { status: "FAILED", createdAt: { gte: failedSince } },
      }) as Promise<number>,
      db.emailDeliveryLog.findMany({
        where: { status: "FAILED" },
        select: { triggerName: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        take: 1,
      }) as Promise<Row[]>,
    ]);
    if (Number(failedCount) > 0) {
      add({
        id: "email-failures",
        title: "Check failed emails",
        description: String(latestFailure[0]?.triggerName ?? "Email") +
          " delivery failed in the last day. Open analytics health for details.",
        count: Number(failedCount),
        href: "/admin/analytics",
        severity: "urgent",
        oldestAt: dateValue(latestFailure[0]?.createdAt),
      });
    }
  } catch {
    // Fail soft during rollout.
  }

  const severityRank: Record<ActionQueueSeverity, number> = {
    urgent: 0,
    attention: 1,
    info: 2,
  };
  return items.sort((a, b) => {
    const severity = severityRank[a.severity] - severityRank[b.severity];
    if (severity !== 0) return severity;
    const aTime = a.oldestAt ? new Date(a.oldestAt).getTime() : Number.MAX_SAFE_INTEGER;
    const bTime = b.oldestAt ? new Date(b.oldestAt).getTime() : Number.MAX_SAFE_INTEGER;
    return aTime - bTime;
  });
}
