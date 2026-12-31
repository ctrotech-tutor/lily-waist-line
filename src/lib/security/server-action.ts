import "server-only";

import type { z } from "zod";

import { getCurrentUser } from "@/lib/auth/guards";
import type { AuthUser } from "@/lib/auth/types";

import {
  ERROR_CODES,
  getZodErrorMessage,
  isControlFlowError,
  type ActionResult,
  type ErrorCode,
} from "./error-handling";
import { getRequestMeta, writeAuditLog } from "./audit-log";

/**
 * Server Action security wrapper — the single choke point for mutations.
 *
 * Order of checks (never trust the client):
 * 1. Authentication  (Supabase getUser + DB profile)
 * 2. Authorization   (role / email-verified)
 * 3. Input           (Zod schema, server-side re-validation)
 * 4. Handler         (domain logic; ownership scoping inside)
 * 5. Audit           (optional, written after successful mutation)
 *
 * Unlike the legacy wrapper this never calls redirect() — actions return
 * typed ActionResults and let the client route. (redirect() inside an
 * action throws NEXT_REDIRECT, which breaks React Query mutations.)
 */

export class ActionError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message?: string) {
    super(message ?? code);
    this.name = "ActionError";
    this.code = code;
  }
}

export interface ActionContext {
  user: AuthUser;
}

interface BaseOptions {
  audit?: {
    action: string;
    entity: string;
    entityId?: string | null;
  };
}

type Handler<TInput, TOutput> = (
  ctx: ActionContext,
  data: TInput,
) => Promise<TOutput>;

async function execute<TInput, TOutput>(
  opts: BaseOptions & {
    requireAdmin?: boolean;
    requireVerified?: boolean;
    schema?: z.ZodType<TInput>;
    data?: unknown;
  },
  handler: Handler<TInput, TOutput>,
): Promise<ActionResult<TOutput>> {
  try {
    // 1–2. AuthN/AuthZ
    const user = await getCurrentUser();
    if (!user) {
      return { success: false, error: "Please log in to continue", code: ERROR_CODES.UNAUTHORIZED };
    }
    if (opts.requireAdmin && user.role !== "ADMIN") {
      return {
        success: false,
        error: "You do not have permission to perform this action",
        code: ERROR_CODES.FORBIDDEN,
      };
    }
    if (opts.requireVerified && !user.emailVerified) {
      return {
        success: false,
        error: "Please verify your email to continue",
        code: ERROR_CODES.UNAUTHORIZED,
      };
    }

    // 3. Input validation
    let validated = opts.data as TInput;
    if (opts.schema) {
      validated = await opts.schema.parseAsync(opts.data);
    }

    // 4. Domain handler
    const data = await handler({ user }, validated);

    // 5. Audit
    if (opts.audit) {
      const meta = await getRequestMeta();
      await writeAuditLog({
        actorId: user.id,
        actorRole: user.role,
        action: opts.audit.action,
        entity: opts.audit.entity,
        entityId: opts.audit.entityId ?? null,
        ...meta,
      });
    }

    return { success: true, data };
  } catch (error) {
    if (isControlFlowError(error)) throw error;

    const zodMessage = getZodErrorMessage(error);
    if (zodMessage) {
      return { success: false, error: zodMessage, code: ERROR_CODES.VALIDATION_ERROR };
    }
    if (error instanceof ActionError) {
      return { success: false, error: error.message, code: error.code };
    }

    console.error("[server-action] unhandled error:", error);
    return {
      success: false,
      error: "Something went wrong. Please try again",
      code: ERROR_CODES.INTERNAL_ERROR,
    };
  }
}

/** Authenticated customer/admin action. */
export function withUserAction<TInput, TOutput>(
  opts: BaseOptions & { requireVerified?: boolean; schema?: z.ZodType<TInput>; data?: unknown },
  handler: Handler<TInput, TOutput>,
): Promise<ActionResult<TOutput>> {
  return execute({ ...opts, requireAdmin: false }, handler);
}

/** Admin-only action. */
export function withAdminAction<TInput, TOutput>(
  opts: BaseOptions & { schema?: z.ZodType<TInput>; data?: unknown },
  handler: Handler<TInput, TOutput>,
): Promise<ActionResult<TOutput>> {
  return execute({ ...opts, requireAdmin: true }, handler);
}

/**
 * Ownership assertion for handlers that loaded a resource by id.
 * Throws ActionError(FORBIDDEN) when the resource belongs to someone else.
 * Admins bypass ownership when `allowAdmin` is true.
 */
export function assertOwnership(
  resourceOwnerId: string | null | undefined,
  user: AuthUser,
  opts?: { allowAdmin?: boolean },
): void {
  if (opts?.allowAdmin && user.role === "ADMIN") return;
  if (!resourceOwnerId || resourceOwnerId !== user.id) {
    throw new ActionError(ERROR_CODES.FORBIDDEN);
  }
}
