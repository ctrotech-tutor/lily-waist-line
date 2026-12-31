import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ScrollText, Search } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AdminEmptyState, AdminPageHeader } from "@/features/admin/components/admin-kit";
import { Input } from "@/components/ui/input";
import { requireAdminPage } from "@/features/admin/guards";
import {
  getAdminAuditLogs,
  getAuditEntities,
} from "@/features/admin/queries-audit";
import { ROUTES } from "@/lib/config/routes";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Audit logs" };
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
      <summary className="cursor-pointer text-xs font-bold text-rose-300 underline-offset-4 hover:underline">{label}</summary>
      <pre className="mt-1.5 max-h-48 overflow-auto rounded-xl bg-rose-950 px-3.5 py-2.5 text-[11px] leading-relaxed text-rose-50">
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
    "h-11 rounded-2xl border border-neutral-300 bg-neutral-100 px-3.5 text-sm font-medium shadow-sm transition-all hover:border-rose-300 focus-visible:border-rose-400 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-400/30";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Records"
        title="Audit logs"
        description={`${result.total} recorded ${result.total === 1 ? "action" : "actions"}, newest first.`}
      />

      <form method="get" action={ROUTES.ADMIN_AUDIT_LOGS} className="flex flex-wrap items-center gap-3 rounded-[1.35rem] border border-rose-800/80 bg-neutral-100 p-3 shadow-card">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-neutral-500" aria-hidden />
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
        <AdminEmptyState
          icon={ScrollText}
          title="No audit entries"
          description="Actions across the store will appear here."
        />
      ) : (
        <Card className="overflow-hidden border-rose-800/80 shadow-card">
          <CardContent className="p-0">
            <ul className="divide-y divide-rose-100/70">
              {result.logs.map((log) => (
                <li key={log.id} className="px-5 py-3.5 transition-colors hover:bg-rose-900/50">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="rounded-lg bg-rose-950 px-2.5 py-1 font-mono text-xs font-bold text-white shadow-sm">{log.action}</span>
                    <span className="rounded-full border border-neutral-200 bg-cream px-2.5 py-0.5 text-xs font-semibold text-neutral-700">
                      {log.entity}
                    </span>
                    <span className="text-xs text-neutral-500">
                      {log.actorEmail ?? "system"}
                      {log.actorRole ? ` (${log.actorRole.toLowerCase()})` : ""}
                    </span>
                    <span className="ml-auto text-xs text-neutral-500">
                      {new Date(log.createdAt).toLocaleString("en-US")}
                      {log.ip ? ` · ${log.ip}` : ""}
                    </span>
                  </div>
                  {log.entityId && (
                    <p className="mt-1 truncate font-mono text-xs text-neutral-500">{log.entityId}</p>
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
          <span className="rounded-full border border-rose-800 bg-neutral-100 px-3.5 py-1.5 text-sm font-semibold text-neutral-700 shadow-sm">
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
