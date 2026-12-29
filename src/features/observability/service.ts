import "server-only";

import prisma from "@/lib/db/prisma";

import { sanitizeStorefrontEventInput } from "./policy";

function cleanError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error ?? "Unknown error");
  return message.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 300) || "Unknown error";
}

function cleanCounts(value: unknown): Record<string, string | number | boolean | null> | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return { count: Math.round(value) };
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;

  const output: Record<string, string | number | boolean | null> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (typeof raw === "number" && Number.isFinite(raw)) output[key.slice(0, 60)] = Math.round(raw * 100) / 100;
    else if (typeof raw === "string") output[key.slice(0, 60)] = raw.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 120);
    else if (typeof raw === "boolean" || raw === null) output[key.slice(0, 60)] = raw;
    if (Object.keys(output).length >= 20) break;
  }
  return Object.keys(output).length > 0 ? output : undefined;
}

export async function recordStorefrontEvent(raw: unknown, userId?: string | null): Promise<boolean> {
  const event = sanitizeStorefrontEventInput(raw);
  if (!event) return false;

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;
    await db.storefrontEvent.create({
      data: {
        eventType: event.eventType,
        path: event.path,
        productId: event.productId,
        variantId: event.variantId,
        sessionId: event.sessionId,
        userId: userId ?? null,
        metadata: event.metadata,
      },
    });
    return true;
  } catch (error) {
    console.error("[observability] event record failed:", error);
    return false;
  }
}

export async function recordEmailDelivery(input: {
  triggerName: string;
  provider?: string | null;
  status: "SENT" | "FAILED" | "SKIPPED";
  errorMessage?: string | null;
}): Promise<void> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;
    await db.emailDeliveryLog.create({
      data: {
        triggerName: input.triggerName.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80) || "unknown",
        provider: input.provider?.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 40) || null,
        status: input.status,
        errorMessage: input.errorMessage ? cleanError(input.errorMessage) : null,
      },
    });
  } catch {
    // Observability must never break email delivery or shopper flows.
  }
}

export async function startAutomationRun(jobName: string): Promise<string | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;
    const row = await db.automationRun.create({
      data: {
        jobName: jobName.slice(0, 80),
        status: "RUNNING",
        startedAt: new Date(),
      },
      select: { id: true },
    });
    return typeof row?.id === "string" ? row.id : null;
  } catch {
    return null;
  }
}

export async function finishAutomationRun(
  runId: string | null,
  input: {
    status: "SUCCESS" | "FAILED";
    counts?: unknown;
    errorMessage?: string | null;
  },
): Promise<void> {
  if (!runId) return;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;
    await db.automationRun.update({
      where: { id: runId },
      data: {
        status: input.status,
        counts: cleanCounts(input.counts),
        errorMessage: input.errorMessage ? cleanError(input.errorMessage) : null,
        finishedAt: new Date(),
      },
    });
  } catch {
    // Health logging is best effort.
  }
}

/** Runs an automation sweep and records its outcome for the admin health view. */
export async function runRecordedAutomation<T>(
  jobName: string,
  operation: () => Promise<T>,
  countsFromResult?: (result: T) => unknown,
): Promise<T> {
  const runId = await startAutomationRun(jobName);
  try {
    const result = await operation();
    await finishAutomationRun(runId, {
      status: "SUCCESS",
      counts: countsFromResult ? countsFromResult(result) : result,
    });
    return result;
  } catch (error) {
    await finishAutomationRun(runId, {
      status: "FAILED",
      errorMessage: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
}
