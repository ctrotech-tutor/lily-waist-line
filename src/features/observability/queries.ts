import "server-only";

import prisma from "@/lib/db/prisma";

import {
  FUNNEL_EVENT_ORDER,
  STOREFRONT_EVENT_TYPES,
  type StorefrontEventType,
} from "./policy";

type Row = Record<string, unknown>;

export interface AutomationRunSummary {
  id: string;
  jobName: string;
  status: string;
  counts: Record<string, string | number | boolean | null>;
  errorMessage: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export interface EmailFailureSummary {
  triggerName: string;
  errorMessage: string | null;
  createdAt: string;
}

export interface ObservabilityOverview {
  eventCounts30d: Record<StorefrontEventType, number>;
  totalEvents30d: number;
  sessions30d: number;
  topProductViews: Array<{ productId: string; productName: string; count: number }>;
  latestRuns: AutomationRunSummary[];
  failedRuns7d: number;
  emailSent30d: number;
  emailFailed30d: number;
  emailSkipped30d: number;
  latestEmailFailures: EmailFailureSummary[];
}

export const EMPTY_OBSERVABILITY: ObservabilityOverview = {
  eventCounts30d: Object.fromEntries(
    STOREFRONT_EVENT_TYPES.map((eventType) => [eventType, 0]),
  ) as Record<StorefrontEventType, number>,
  totalEvents30d: 0,
  sessions30d: 0,
  topProductViews: [],
  latestRuns: [],
  failedRuns7d: 0,
  emailSent30d: 0,
  emailFailed30d: 0,
  emailSkipped30d: 0,
  latestEmailFailures: [],
};

function iso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return value === null || value === undefined ? "" : String(value);
}

function countsRecord(value: unknown): Record<string, string | number | boolean | null> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const output: Record<string, string | number | boolean | null> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (typeof raw === "number" || typeof raw === "string" || typeof raw === "boolean" || raw === null) {
      output[key] = raw;
    }
  }
  return output;
}

/**
 * Tier 5 funnel + automation health snapshot. Every section is fail-soft so
 * the analytics page still renders before migration 0007 is applied or if
 * one observability table is temporarily unavailable.
 */
export async function getObservabilityOverview(now: Date = new Date()): Promise<ObservabilityOverview> {
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const overview: ObservabilityOverview = {
    ...EMPTY_OBSERVABILITY,
    eventCounts30d: { ...EMPTY_OBSERVABILITY.eventCounts30d },
    topProductViews: [],
    latestRuns: [],
    latestEmailFailures: [],
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = prisma as any;

  try {
    const groups = (await db.storefrontEvent.groupBy({
      by: ["eventType"],
      where: { createdAt: { gte: thirtyDaysAgo } },
      _count: { _all: true },
    })) as Array<{ eventType: string; _count: { _all: number } }>;

    for (const group of groups) {
      if (group.eventType in overview.eventCounts30d) {
        overview.eventCounts30d[group.eventType as StorefrontEventType] = Number(group._count._all ?? 0);
      }
    }
    overview.totalEvents30d = FUNNEL_EVENT_ORDER.reduce(
      (sum, eventType) => sum + overview.eventCounts30d[eventType],
      0,
    ) + overview.eventCounts30d.referral_landing_view + overview.eventCounts30d.loyalty_view;
  } catch {
    // Fail soft.
  }

  try {
    const sessionGroups = (await db.storefrontEvent.groupBy({
      by: ["sessionId"],
      where: { createdAt: { gte: thirtyDaysAgo }, sessionId: { not: null } },
      take: 10000,
    })) as Array<Row>;
    overview.sessions30d = sessionGroups.length;
  } catch {
    // Fail soft.
  }

  try {
    const productGroups = (await db.storefrontEvent.groupBy({
      by: ["productId"],
      where: {
        eventType: "product_view",
        createdAt: { gte: thirtyDaysAgo },
        productId: { not: null },
      },
      _count: { _all: true },
      orderBy: { _count: { _all: "desc" } },
      take: 5,
    })) as Array<{ productId: string | null; _count: { _all: number } }>;

    const ids = productGroups.map((group) => group.productId).filter((id): id is string => Boolean(id));
    const products = ids.length
      ? ((await prisma.product.findMany({
          where: { id: { in: ids } },
          select: { id: true, name: true },
        })) as unknown as Array<{ id: string; name: string }>)
      : [];
    const byId = new Map(products.map((product) => [product.id, product.name]));
    overview.topProductViews = productGroups
      .filter((group) => group.productId)
      .map((group) => ({
        productId: group.productId as string,
        productName: byId.get(group.productId as string) ?? "Product",
        count: Number(group._count._all ?? 0),
      }));
  } catch {
    // Fail soft.
  }

  try {
    const runs = (await db.automationRun.findMany({
      select: {
        id: true,
        jobName: true,
        status: true,
        counts: true,
        errorMessage: true,
        startedAt: true,
        finishedAt: true,
      },
      orderBy: { createdAt: "desc" },
      take: 24,
    })) as Row[];

    overview.latestRuns = runs.map((row) => ({
      id: String(row.id),
      jobName: String(row.jobName ?? "automation"),
      status: String(row.status ?? "UNKNOWN"),
      counts: countsRecord(row.counts),
      errorMessage: (row.errorMessage as string | null) ?? null,
      startedAt: iso(row.startedAt),
      finishedAt: row.finishedAt ? iso(row.finishedAt) : null,
    }));
  } catch {
    // Fail soft.
  }

  try {
    overview.failedRuns7d = Number(
      (await db.automationRun.count({
        where: { status: "FAILED", createdAt: { gte: sevenDaysAgo } },
      })) ?? 0,
    );
  } catch {
    // Fail soft.
  }

  try {
    const groups = (await db.emailDeliveryLog.groupBy({
      by: ["status"],
      where: { createdAt: { gte: thirtyDaysAgo } },
      _count: { _all: true },
    })) as Array<{ status: string; _count: { _all: number } }>;

    for (const group of groups) {
      if (group.status === "SENT") overview.emailSent30d = Number(group._count._all ?? 0);
      if (group.status === "FAILED") overview.emailFailed30d = Number(group._count._all ?? 0);
      if (group.status === "SKIPPED") overview.emailSkipped30d = Number(group._count._all ?? 0);
    }

    const failures = (await db.emailDeliveryLog.findMany({
      where: { status: "FAILED" },
      select: { triggerName: true, errorMessage: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 8,
    })) as Row[];
    overview.latestEmailFailures = failures.map((row) => ({
      triggerName: String(row.triggerName ?? "email"),
      errorMessage: (row.errorMessage as string | null) ?? null,
      createdAt: iso(row.createdAt),
    }));
  } catch {
    // Fail soft.
  }

  return overview;
}
