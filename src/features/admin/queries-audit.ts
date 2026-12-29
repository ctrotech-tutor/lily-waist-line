import "server-only";

import prisma from "@/lib/db/prisma";

type Row = Record<string, unknown>;

function iso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

export interface AdminAuditLogItem {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  actorEmail: string | null;
  actorRole: string | null;
  before: unknown;
  after: unknown;
  ip: string | null;
  createdAt: string;
}

export interface AdminAuditLogsResult {
  logs: AdminAuditLogItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminAuditLogsFilters {
  entity?: string;
  action?: string;
  q?: string;
  page: number;
  pageSize: number;
}

/** Paginated audit-log viewer with entity/action/search filters. */
export async function getAdminAuditLogs(
  filters: AdminAuditLogsFilters,
): Promise<AdminAuditLogsResult> {
  const where: Row = {};
  if (filters.entity) where.entity = filters.entity;
  if (filters.action) where.action = { contains: filters.action, mode: "insensitive" };
  if (filters.q) {
    where.OR = [
      { entityId: { contains: filters.q, mode: "insensitive" } },
      { actor: { email: { contains: filters.q, mode: "insensitive" } } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.auditLog.findMany({
      where: where as never,
      include: { actor: { select: { email: true, role: true } } },
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
    }) as unknown as Promise<Row[]>,
    prisma.auditLog.count({ where: where as never }) as unknown as Promise<number>,
  ]);

  return {
    logs: rows.map((row) => {
      const actor = (row.actor as Row | undefined) ?? {};
      return {
        id: String(row.id),
        action: String(row.action),
        entity: String(row.entity),
        entityId: (row.entityId as string | null) ?? null,
        actorEmail: (actor.email as string | undefined) ?? null,
        actorRole: (actor.role as string | undefined) ?? null,
        before: row.before ?? null,
        after: row.after ?? null,
        ip: (row.ip as string | null) ?? null,
        createdAt: iso(row.createdAt) ?? "",
      };
    }),
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
  };
}

/** Distinct audited entity names for the filter dropdown. */
export async function getAuditEntities(): Promise<string[]> {
  const rows = (await prisma.auditLog.findMany({
    select: { entity: true },
    distinct: ["entity"],
    orderBy: { entity: "asc" },
  })) as unknown as Row[];
  return rows.map((row) => String(row.entity));
}
