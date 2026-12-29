import "server-only";

import nodemailer, { type Transporter } from "nodemailer";

import { serverEnv } from "@/lib/env/server";

/**
 * Transactional email sender.
 *
 * Provider resolution (first configured wins):
 * 1. Resend HTTP API (RESEND_API_KEY)
 * 2. SMTP via nodemailer (SMTP_HOST/PORT/USER/PASSWORD)
 * 3. Dev no-op — logs and reports `skipped: true` so callers can surface
 *    "email not configured" in admin/dev contexts without throwing.
 *
 * Templates/triggers live in features/notifications (Phase 8); this module
 * only knows how to deliver a {to, subject, html, text} payload.
 */

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}

export type SendEmailResult =
  | { success: true; provider: "resend" | "smtp"; id?: string }
  | { success: false; skipped?: boolean; error: string };

const DEFAULT_FROM = "Lily Waist Line <orders@lilywaistline.com>";

function getFromAddress(): string {
  return serverEnv.EMAIL_FROM?.trim() || DEFAULT_FROM;
}

let cachedTransporter: Transporter | undefined;

function getSmtpTransporter(): Transporter | null {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = serverEnv;
  if (!SMTP_HOST) return null;

  cachedTransporter ??= nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT ?? 587,
    secure: (SMTP_PORT ?? 587) === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
  });
  return cachedTransporter;
}

async function sendViaResend(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = serverEnv.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY not configured");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: getFromAddress(),
      to: [input.to],
      subject: input.subject,
      html: input.html,
      text: input.text,
      reply_to: input.replyTo,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend rejected the email (HTTP ${response.status}) ${detail}`.trim());
  }

  const payload = (await response.json().catch(() => ({}))) as { id?: string };
  return { success: true, provider: "resend", id: payload.id };
}

async function sendViaSmtp(input: SendEmailInput): Promise<SendEmailResult> {
  const transporter = getSmtpTransporter();
  if (!transporter) throw new Error("SMTP not configured");

  const info = await transporter.sendMail({
    from: getFromAddress(),
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
    replyTo: input.replyTo,
  });
  return { success: true, provider: "smtp", id: info.messageId };
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  try {
    if (serverEnv.RESEND_API_KEY) {
      return await sendViaResend(input);
    }
    if (serverEnv.SMTP_HOST) {
      return await sendViaSmtp(input);
    }
  } catch (error) {
    console.error("[email] delivery failed:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Email delivery failed",
    };
  }

  // No provider configured (local dev before email setup).
  console.warn(
    `[email] skipped (no provider configured) — to=${input.to} subject="${input.subject}"`,
  );
  return { success: false, skipped: true, error: "Email provider not configured" };
}
