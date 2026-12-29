import "server-only";

import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

import { serverEnv } from "@/lib/env/server";

/**
 * Rate limiting with a shared store.
 *
 * Production: Upstash Redis (atomic, serverless-safe) when
 * UPSTASH_REDIS_REST_URL/TOKEN are configured.
 * Development: in-memory fallback with identical semantics - limits still
 * enforced per-process so behavior is testable without cloud credentials.
 *
 * The legacy implementation was in-memory-only, which silently fails open
 * across serverless instances. This version fails closed to memory only
 * when Upstash is not configured at all.
 */

export interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
  blockDurationMs: number;
}

export const RATE_LIMIT_CONFIGS = {
  login: { maxAttempts: 5, windowMs: 15 * 60 * 1000, blockDurationMs: 30 * 60 * 1000 },
  signup: { maxAttempts: 5, windowMs: 60 * 60 * 1000, blockDurationMs: 60 * 60 * 1000 },
  orderCreation: { maxAttempts: 3, windowMs: 60 * 60 * 1000, blockDurationMs: 60 * 60 * 1000 },
  fileUpload: { maxAttempts: 10, windowMs: 60 * 60 * 1000, blockDurationMs: 30 * 60 * 1000 },
  passwordReset: { maxAttempts: 3, windowMs: 60 * 60 * 1000, blockDurationMs: 60 * 60 * 1000 },
  emailResend: { maxAttempts: 3, windowMs: 60 * 60 * 1000, blockDurationMs: 60 * 60 * 1000 },
  stockNotify: { maxAttempts: 5, windowMs: 60 * 60 * 1000, blockDurationMs: 60 * 60 * 1000 },
  storefrontEvent: { maxAttempts: 60, windowMs: 60 * 1000, blockDurationMs: 10 * 60 * 1000 },
} as const satisfies Record<string, RateLimitConfig>;

export type RateLimitAction = keyof typeof RATE_LIMIT_CONFIGS;

export interface RateLimitResult {
  allowed: boolean;
  remaining?: number;
  /** Epoch ms when the window/block resets. */
  resetTime?: number;
}

// ── Upstash-backed limiter (lazy) ────────────────────────────
let upstashLimiters: Map<RateLimitAction, Ratelimit> | null = null;

function getUpstashLimiters(): Map<RateLimitAction, Ratelimit> | null {
  const url = serverEnv.UPSTASH_REDIS_REST_URL;
  const token = serverEnv.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  if (!upstashLimiters) {
    const redis = new Redis({ url, token });
    upstashLimiters = new Map(
      (Object.entries(RATE_LIMIT_CONFIGS) as Array<[RateLimitAction, RateLimitConfig]>).map(
        ([action, config]) => [
          action,
          new Ratelimit({
            redis,
            prefix: `lily-waist-line:rl:${action}`,
            limiter: Ratelimit.fixedWindow(config.maxAttempts, `${config.windowMs} ms`),
          }),
        ],
      ),
    );
  }
  return upstashLimiters;
}

// ── In-memory fallback ───────────────────────────────────────
interface MemoryEntry {
  count: number;
  windowStartedAt: number;
  blockedUntil?: number;
}

const memoryStore = new Map<string, MemoryEntry>();

function checkMemory(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  const entry = memoryStore.get(key);

  if (entry?.blockedUntil && entry.blockedUntil > now) {
    return { allowed: false, resetTime: entry.blockedUntil };
  }

  if (!entry || now - entry.windowStartedAt > config.windowMs) {
    memoryStore.set(key, { count: 1, windowStartedAt: now });
    return {
      allowed: true,
      remaining: config.maxAttempts - 1,
      resetTime: now + config.windowMs,
    };
  }

  entry.count += 1;

  if (entry.count > config.maxAttempts) {
    entry.blockedUntil = now + config.blockDurationMs;
    console.warn(`[rate-limit] blocked ${key} until ${new Date(entry.blockedUntil).toISOString()}`);
    return { allowed: false, resetTime: entry.blockedUntil };
  }

  return {
    allowed: true,
    remaining: config.maxAttempts - entry.count,
    resetTime: entry.windowStartedAt + config.windowMs,
  };
}

/** Test/ops helper: drop all in-memory entries (no-op for Upstash keys). */
export function clearInMemoryRateLimits(): void {
  memoryStore.clear();
}

// ── Public API ───────────────────────────────────────────────
export async function checkRateLimit(
  identifier: string,
  actionType: RateLimitAction,
): Promise<RateLimitResult> {
  const config: RateLimitConfig = RATE_LIMIT_CONFIGS[actionType];
  const key = `${actionType}:${identifier.toLowerCase()}`;

  const limiters = getUpstashLimiters();
  if (limiters) {
    try {
      const result = await limiters.get(actionType)!.limit(identifier.toLowerCase());
      return {
        allowed: result.success,
        remaining: result.remaining,
        resetTime: result.reset,
      };
    } catch (error) {
      // Store unreachable - fail over to memory rather than failing open.
      console.error("[rate-limit] Upstash error, falling back to memory:", error);
    }
  }

  return checkMemory(key, config);
}

export async function resetRateLimit(
  identifier: string,
  actionType: RateLimitAction,
): Promise<void> {
  const limiters = getUpstashLimiters();
  if (limiters) {
    // `delete` exists on some @upstash/ratelimit versions; guard for safety.
    const limiter = limiters.get(actionType) as unknown as {
      delete?: (id: string) => Promise<unknown>;
    };
    await limiter.delete?.(identifier.toLowerCase()).catch(() => undefined);
  }
  memoryStore.delete(`${actionType}:${identifier.toLowerCase()}`);
}

export const checkLoginRateLimit = (email: string) => checkRateLimit(email, "login");
export const checkSignupRateLimit = (email: string) => checkRateLimit(email, "signup");
export const checkOrderRateLimit = (userId: string) => checkRateLimit(userId, "orderCreation");
export const checkUploadRateLimit = (userId: string) => checkRateLimit(userId, "fileUpload");
export const checkPasswordResetRateLimit = (email: string) =>
  checkRateLimit(email, "passwordReset");
export const checkEmailResendRateLimit = (email: string) => checkRateLimit(email, "emailResend");
export const checkStockNotifyRateLimit = (email: string) => checkRateLimit(email, "stockNotify");
export const checkStorefrontEventRateLimit = (identifier: string) =>
  checkRateLimit(identifier, "storefrontEvent");
