import "server-only";

import { headers } from "next/headers";

import prisma from "@/lib/db/prisma";

/** Plain JSON value - structurally compatible with Prisma's InputJsonValue. */
export type AuditJsonValue =
  | string
  | number
  | boolean
  | null
  | AuditJsonValue[]
  | { [key: string]: AuditJsonValue };

/**
 * Audit trail writes. Every privileged mutation (admin actions, payment
 * verification, user role changes, destructive ops) must write a row.
 * Failures are logged, never thrown - an audit outage must not break the
 * underlying operation, but it must be loud in the server logs.
 */

export type Role = "CUSTOMER" | "ADMIN";

export interface AuditLogInput {
  actorId?: string | null;
  actorRole?: Role | null;
  action: string;
  entity: string;
  entityId?: string | null;
  before?: AuditJsonValue | null;
  after?: AuditJsonValue | null;
  ip?: string | null;
  userAgent?: string | null;
}

/** Best-effort request metadata for audit rows (Server Actions / handlers). */
export async function getRequestMeta(): Promise<{ ip: string | null; userAgent: string | null }> {
  try {
    const h = await headers();
    const forwarded = h.get("x-forwarded-for");
    const ip =
      h.get("x-real-ip") ||
      forwarded?.split(",")[0]?.trim() ||
      null;
    return { ip, userAgent: h.get("user-agent") };
  } catch {
    return { ip: null, userAgent: null };
  }
}

export async function writeAuditLog(input: AuditLogInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorRole: input.actorRole ?? null,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        before: (input.before ?? undefined) as never,
        after: (input.after ?? undefined) as never,
        ip: input.ip ?? null,
        userAgent: input.userAgent ?? null,
      },
    });
  } catch (error) {
    console.error("[audit-log] failed to write audit row:", {
      action: input.action,
      entity: input.entity,
      entityId: input.entityId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
