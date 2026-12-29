/**
 * Security event logging — structured, sanitized, never sensitive.
 * Never log: passwords, tokens, secrets, payment details, full payloads.
 */

export interface SecurityLogEntry {
  timestamp: string;
  level: "INFO" | "WARN" | "ERROR";
  category: "AUTH" | "PAYMENT" | "ORDER" | "ADMIN" | "SYSTEM";
  event: string;
  userId?: string;
  email?: string;
  ip?: string;
  userAgent?: string;
  details?: Record<string, unknown>;
}

const SENSITIVE_KEY_PARTS = [
  "password",
  "token",
  "secret",
  "key",
  "creditcard",
  "credit_card",
  "ssn",
  "bankaccount",
  "routing",
  "cvv",
  "expiry",
  "pin",
] as const;

export function sanitizeLogDetails(
  details: Record<string, unknown>,
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(details)) {
    const lowerKey = key.toLowerCase();
    if (SENSITIVE_KEY_PARTS.some((part) => lowerKey.includes(part))) {
      sanitized[key] = "[REDACTED]";
    } else if (typeof value === "string" && value.length > 200) {
      sanitized[key] = `${value.slice(0, 200)}...`;
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

function logSecurityEvent(entry: SecurityLogEntry): void {
  const payload = {
    ...entry,
    details: entry.details ? sanitizeLogDetails(entry.details) : undefined,
  };
  const line = `[SECURITY] ${JSON.stringify(payload)}`;
  if (entry.level === "ERROR") console.error(line);
  else if (entry.level === "WARN") console.warn(line);
  else console.log(line);
}

export function logFailedLogin(email: string, ip?: string, userAgent?: string, reason?: string): void {
  logSecurityEvent({
    timestamp: new Date().toISOString(),
    level: "WARN",
    category: "AUTH",
    event: "FAILED_LOGIN",
    email: email.toLowerCase(),
    ip,
    userAgent,
    details: reason ? { reason } : undefined,
  });
}

export function logSuccessfulLogin(userId: string, email: string, ip?: string, userAgent?: string): void {
  logSecurityEvent({
    timestamp: new Date().toISOString(),
    level: "INFO",
    category: "AUTH",
    event: "SUCCESSFUL_LOGIN",
    userId,
    email: email.toLowerCase(),
    ip,
    userAgent,
  });
}

export function logSecurityEventSimple(
  category: SecurityLogEntry["category"],
  event: string,
  opts?: {
    level?: SecurityLogEntry["level"];
    userId?: string;
    ip?: string;
    userAgent?: string;
    details?: Record<string, unknown>;
  },
): void {
  logSecurityEvent({
    timestamp: new Date().toISOString(),
    level: opts?.level ?? "WARN",
    category,
    event,
    userId: opts?.userId,
    ip: opts?.ip,
    userAgent: opts?.userAgent,
    details: opts?.details,
  });
}
