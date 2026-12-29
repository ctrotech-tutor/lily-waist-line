import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { requireAdminPage } from "@/features/admin/guards";
import {
  getAdminAuditLogs,
  getAuditEntities,
} from "@/features/admin/queries-audit";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Audit logs — Lily Waist Line Admin" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

interface AdminAuditLogsPageProps {
  searchParams: Promise<{
    entity?: string;
    action?: string;
    q?: string;
    page?: string;
  }>;
}

function buildHref(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "" && value !== 1) qs.set(key, String(value));
  }
  const query = qs.toString();
  return query ? `${ROUTES.ADMIN_AUDIT_LOGS}?${query}` : ROUTES.ADMIN_AUDIT_LOGS;
}

function JsonDetails({ label, value }: { label: string; value: unknown }) {
  if (value === null || value === undefined) return null;
  return (
    <details className="mt-1">
      <summary className="cursor-pointer text-xs font-medium text-rose-700">{label}</summary>
      <pre className="mt-1 max-h-48 overflow-auto rounded-lg bg-neutral-950 px-3 py-2 text-[11px] leading-relaxed text-neutral-100">
        {JSON.stringify(value, null, 2)}
      </pre>
    </details>
  );
}

export default async function AdminAuditLogsPage({ searchParams }: AdminAuditLogsPageProps) {
  await requireAdminPage();
  const params = await searchParams;

  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const [result, entities] = await Promise.all([
    getAdminAuditLogs({
      entity: params.entity || undefined,
      action: params.action?.trim() || undefined,
      q: params.q?.trim() || undefined,
      page,
      pageSize: PAGE_SIZE,
    }).catch(() => ({
      logs: [],
      total: 0,
      page,
      pageSize: PAGE_SIZE,
      totalPages: 1,
    })),
    getAuditEntities().catch(() => [] as string[]),
  ]);

  const filter = {
    entity: params.entity ?? "",
    action: params.action ?? "",
    q: params.q ?? "",
  };

  const selectClassName =
    "h-10 rounded-xl border border-neutral-300 bg-white px-3 text-sm shadow-sm focus-visible:border-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600/25";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl text-neutral-950">Audit logs</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {result.total} recorded {result.total === 1 ? "action" : "actions"}, newest first.
        </p>
      </div>

      <form method="get" action={ROUTES.ADMIN_AUDIT_LOGS} className="flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-400" aria-hidden />
          <Input name="q" defaultValue={filter.q} placeholder="Search entity ID or actor email…" className="pl-9" />
        </div>
        <select name="entity" defaultValue={filter.entity} aria-label="Entity" className={selectClassName}>
          <option value="">All entities</option>
          {entities.map((entity) => (
            <option key={entity} value={entity}>
              {entity}
            </option>
          ))}
        </select>
        <Input
          name="action"
          defaultValue={filter.action}
          placeholder="Action contains… (e.g. orders.payment)"
          className="w-64"
          aria-label="Action contains"
        />
        <button type="submit" className={buttonVariants()}>
          Filter
        </button>
      </form>

      {result.logs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
          <p className="font-medium text-neutral-900">No audit entries</p>
          <p className="mt-1 text-sm text-neutral-500">Actions across the store will appear here.</p>
        </div>
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y divide-neutral-100">
              {result.logs.map((log) => (
                <li key={log.id} className="px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono text-sm font-semibold text-neutral-950">{log.action}</span>
                    <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600">
                      {log.entity}
                    </span>
                    <span className="text-xs text-neutral-500">
                      {log.actorEmail ?? "system"}
                      {log.actorRole ? ` (${log.actorRole.toLowerCase()})` : ""}
                    </span>
                    <span className="ml-auto text-xs text-neutral-400">
                      {new Date(log.createdAt).toLocaleString("en-US")}
                      {log.ip ? ` · ${log.ip}` : ""}
                    </span>
                  </div>
                  {log.entityId && (
                    <p className="mt-1 truncate font-mono text-xs text-neutral-400">{log.entityId}</p>
                  )}
                  <JsonDetails label="After" value={log.after} />
                  <JsonDetails label="Before" value={log.before} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {result.totalPages > 1 && (
        <nav aria-label="Pagination" className="flex items-center justify-between">
          <span className="text-sm text-neutral-500">
            Page {result.page} of {result.totalPages}
          </span>
          <div className="flex gap-2">
            {result.page > 1 ? (
              <Link
                href={buildHref({ ...filter, page: result.page - 1 })}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <ChevronLeft className="size-4" aria-hidden /> Previous
              </Link>
            ) : (
              <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-40")}>
                <ChevronLeft className="size-4" aria-hidden /> Previous
              </span>
            )}
            {result.page < result.totalPages ? (
              <Link
                href={buildHref({ ...filter, page: result.page + 1 })}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Next <ChevronRight className="size-4" aria-hidden />
              </Link>
            ) : (
              <span className={cn(buttonVariants({ variant: "outline", size: "sm" }), "pointer-events-none opacity-40")}>
                Next <ChevronRight className="size-4" aria-hidden />
              </span>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
