import { ZodError } from "zod";

/**
 * Standardized error handling for Server Actions / route handlers.
 * Rules: user-safe messages, no DB internals, no stack traces, one shape.
 */

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  statusCode: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ApiError;
  message?: string;
}

export const ERROR_CODES = {
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  SESSION_EXPIRED: "SESSION_EXPIRED",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  INVALID_INPUT: "INVALID_INPUT",
  MISSING_REQUIRED_FIELD: "MISSING_REQUIRED_FIELD",
  NOT_FOUND: "NOT_FOUND",
  ALREADY_EXISTS: "ALREADY_EXISTS",
  RESOURCE_CONFLICT: "RESOURCE_CONFLICT",
  INSUFFICIENT_STOCK: "INSUFFICIENT_STOCK",
  PAYMENT_REQUIRED: "PAYMENT_REQUIRED",
  ORDER_CANNOT_BE_CANCELLED: "ORDER_CANNOT_BE_CANCELLED",
  RATE_LIMIT_EXCEEDED: "RATE_LIMIT_EXCEEDED",
  TOO_MANY_ATTEMPTS: "TOO_MANY_ATTEMPTS",
  INTERNAL_ERROR: "INTERNAL_ERROR",
  SERVICE_UNAVAILABLE: "SERVICE_UNAVAILABLE",
  DATABASE_ERROR: "DATABASE_ERROR",
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

const ERROR_MESSAGES: Record<ErrorCode, string> = {
  [ERROR_CODES.UNAUTHORIZED]: "Please log in to continue",
  [ERROR_CODES.FORBIDDEN]: "You do not have permission to perform this action",
  [ERROR_CODES.SESSION_EXPIRED]: "Your session has expired. Please log in again",
  [ERROR_CODES.VALIDATION_ERROR]: "Please check your input and try again",
  [ERROR_CODES.INVALID_INPUT]: "The information provided is invalid",
  [ERROR_CODES.MISSING_REQUIRED_FIELD]: "Required information is missing",
  [ERROR_CODES.NOT_FOUND]: "The requested resource was not found",
  [ERROR_CODES.ALREADY_EXISTS]: "This resource already exists",
  [ERROR_CODES.RESOURCE_CONFLICT]: "This action conflicts with existing data",
  [ERROR_CODES.INSUFFICIENT_STOCK]: "This item is out of stock or has limited availability",
  [ERROR_CODES.PAYMENT_REQUIRED]: "Payment is required to complete this action",
  [ERROR_CODES.ORDER_CANNOT_BE_CANCELLED]: "This order cannot be cancelled at this time",
  [ERROR_CODES.RATE_LIMIT_EXCEEDED]: "Too many requests. Please try again later",
  [ERROR_CODES.TOO_MANY_ATTEMPTS]: "Too many failed attempts. Please try again later",
  [ERROR_CODES.INTERNAL_ERROR]: "Something went wrong. Please try again",
  [ERROR_CODES.SERVICE_UNAVAILABLE]: "Service temporarily unavailable. Please try again later",
  [ERROR_CODES.DATABASE_ERROR]: "Data processing error. Please try again",
};

const ERROR_STATUS_CODES: Record<ErrorCode, number> = {
  [ERROR_CODES.UNAUTHORIZED]: 401,
  [ERROR_CODES.FORBIDDEN]: 403,
  [ERROR_CODES.SESSION_EXPIRED]: 401,
  [ERROR_CODES.VALIDATION_ERROR]: 400,
  [ERROR_CODES.INVALID_INPUT]: 400,
  [ERROR_CODES.MISSING_REQUIRED_FIELD]: 400,
  [ERROR_CODES.NOT_FOUND]: 404,
  [ERROR_CODES.ALREADY_EXISTS]: 409,
  [ERROR_CODES.RESOURCE_CONFLICT]: 409,
  [ERROR_CODES.INSUFFICIENT_STOCK]: 400,
  [ERROR_CODES.PAYMENT_REQUIRED]: 402,
  [ERROR_CODES.ORDER_CANNOT_BE_CANCELLED]: 400,
  [ERROR_CODES.RATE_LIMIT_EXCEEDED]: 429,
  [ERROR_CODES.TOO_MANY_ATTEMPTS]: 429,
  [ERROR_CODES.INTERNAL_ERROR]: 500,
  [ERROR_CODES.SERVICE_UNAVAILABLE]: 503,
  [ERROR_CODES.DATABASE_ERROR]: 500,
};

export function createApiError(
  code: ErrorCode,
  customMessage?: string,
  details?: Record<string, unknown>,
): ApiError {
  return {
    code,
    message: customMessage || ERROR_MESSAGES[code],
    details,
    statusCode: ERROR_STATUS_CODES[code],
  };
}

export function createSuccessResponse<T>(data: T, message?: string): ApiResponse<T> {
  return { success: true, data, message };
}

export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string; code?: ErrorCode };

/** Extract the first user-safe message from a Zod failure. */
export function getZodErrorMessage(error: unknown): string | null {
  if (error instanceof ZodError) {
    return error.issues[0]?.message ?? ERROR_MESSAGES[ERROR_CODES.VALIDATION_ERROR];
  }
  return null;
}

/**
 * Wrap an async function so thrown errors become an INTERNAL_ERROR result
 * instead of crashing the action. Errors are logged server-side with the
 * given label; the client only ever sees the safe message.
 *
 * Note: Next.js control-flow errors (redirect/notFound) are re-thrown.
 */
export function tryAction<T>(
  label: string,
  fn: () => Promise<T>,
): Promise<ActionResult<T>> {
  return (async () => {
    try {
      const data = await fn();
      return { success: true as const, data };
    } catch (error) {
      if (isControlFlowError(error)) throw error;
      console.error(`[action:${label}]`, error);
      return {
        success: false as const,
        error: ERROR_MESSAGES[ERROR_CODES.INTERNAL_ERROR],
        code: ERROR_CODES.INTERNAL_ERROR,
      };
    }
  })();
}

/** Next.js `redirect()`/`notFound()` throw special errors that must propagate. */
export function isControlFlowError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const digest = (error as { digest?: unknown }).digest;
  return typeof digest === "string" && (digest.startsWith("NEXT_REDIRECT") || digest === "NEXT_NOT_FOUND");
}
