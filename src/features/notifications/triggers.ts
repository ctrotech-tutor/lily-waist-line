import "server-only";

import { recordEmailDelivery } from "@/features/observability/service";
import { formatPrice } from "@/features/catalog/pricing";
import type { OrderDetail } from "@/features/orders/types";
import { sendEmail, type SendEmailResult } from "@/lib/email/service";
import { getAppUrl } from "@/lib/config/site";
import prisma from "@/lib/db/prisma";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

import { escapeHtml, firstNameOf } from "./escape";
import {
  getLoginAlertTemplate,
  getOrderCancelledTemplate,
  getOrderConfirmationTemplate,
  getOrderDeliveredTemplate,
  getOrderProcessingTemplate,
  getOrderShippedTemplate,
  getPasswordResetEmailTemplate,
  getPasswordResetSuccessEmailTemplate,
  getPaymentInstructionsTemplate,
  getPaymentReminderTemplate,
  type PaymentReminderStage,
  getBackInStockTemplate,
  getCartReminderTemplate,
  type CartReminderItem,
  getLoyaltyReminderTemplate,
  getPaymentProofReceivedTemplate,
  getPaymentReceivedTemplate,
  getPostDeliveryPromptTemplate,
  getPaymentRejectedTemplate,
  getShippingUpdateTemplate,
  getVerificationEmailTemplate,
  getWelcomeEmailTemplate,
} from "./templates";

export interface EmailCustomer {
  fullName: string;
  email: string;
}

type RenderedTemplate = { subject: string; html: string; text: string };

/**
 * Deliver a rendered template. NEVER throws - email failures must not
 * break checkout, auth, or admin actions (legacy trigger semantics).
 * With no provider configured the underlying service logs a skip.
 */
async function deliver(
  to: string,
  template: RenderedTemplate,
  label: string,
): Promise<SendEmailResult> {
  try {
    const result = await sendEmail({
      to,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });
    await recordEmailDelivery({
      triggerName: label,
      provider: result.success ? result.provider : null,
      status: result.success ? "SENT" : result.skipped ? "SKIPPED" : "FAILED",
      errorMessage: result.success ? null : result.error,
    });
    if (!result.success && !result.skipped) {
      console.error(`[email] ${label} delivery failed:`, result.error);
    }
    return result;
  } catch (error) {
    await recordEmailDelivery({
      triggerName: label,
      status: "FAILED",
      errorMessage: error instanceof Error ? error.message : "Email delivery failed",
    });
    console.error(`[email] ${label} failed:`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Email delivery failed",
    };
  }
}

function esc(value: string): string {
  return escapeHtml(value);
}

function itemNames(order: OrderDetail) {
  return order.items.map((item) => ({
    name: esc(item.productName),
    quantity: item.quantity,
  }));
}

function paymentMethodLabel(order: OrderDetail): string {
  return order.paymentMethod === "PAYPAL" ? "PayPal" : "Cash App";
}

/** Welcome email after signup (legacy: non-blocking). */
export async function sendWelcomeEmail(firstName: string, email: string) {
  const template = getWelcomeEmailTemplate({
    appUrl: getAppUrl(),
    firstName: esc(firstName),
    email,
  });
  await deliver(email, template, "welcome");
}

/** New-sign-in alert (legacy: sent on every password login). */
export async function sendLoginAlertEmail(opts: {
  firstName: string;
  email: string;
  loginTime: string;
  device?: string;
}) {
  const template = getLoginAlertTemplate({
    appUrl: getAppUrl(),
    firstName: esc(opts.firstName),
    email: opts.email,
    loginTime: opts.loginTime,
    device: opts.device,
  });
  await deliver(opts.email, template, "login alert");
}

/** Sent after a successful password reset. */
export async function sendPasswordResetSuccessEmail(firstName: string, email: string) {
  const template = getPasswordResetSuccessEmailTemplate({
    appUrl: getAppUrl(),
    firstName: esc(firstName),
    email,
  });
  await deliver(email, template, "password reset success");
}

/**
 * Branded recovery email via a generated action link (legacy flow).
 * Callers keep responses generic; failures are swallowed here.
 */
export async function sendCustomPasswordResetEmail(firstName: string, email: string) {
  try {
    const appUrl = getAppUrl();
    const { data, error } = await getSupabaseAdmin().auth.admin.generateLink({
      type: "recovery",
      email,
      options: { redirectTo: `${appUrl}/auth/callback` },
    });
    const resetLink = data?.properties?.action_link;
    if (error || !resetLink) {
      console.error("[email] recovery link generation failed:", error?.message);
      return;
    }
    const template = getPasswordResetEmailTemplate({
      appUrl,
      firstName: esc(firstName),
      email,
      resetLink,
    });
    await deliver(email, template, "password reset");
  } catch (error) {
    console.error("[email] password reset email failed:", error);
  }
}

/**
 * Branded verification email via a generated action link (legacy flow,
 * used by resend-verification; initial signup confirmation is sent by
 * Supabase Auth itself).
 */
export async function sendCustomVerificationEmail(firstName: string, email: string) {
  try {
    const appUrl = getAppUrl();
    // Resend case: user already exists with a password - the SDK type
    // requires `password` for signup links, so cast (legacy did the same).
    const { data, error } = await getSupabaseAdmin().auth.admin.generateLink({
      type: "signup",
      email,
      options: { redirectTo: `${appUrl}/auth/callback` },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);
    const verificationLink = data?.properties?.action_link;
    if (error || !verificationLink) {
      console.error("[email] verification link generation failed:", error?.message);
      return;
    }
    const template = getVerificationEmailTemplate({
      appUrl,
      firstName: esc(firstName),
      email,
      verificationLink,
    });
    await deliver(email, template, "verification");
  } catch (error) {
    console.error("[email] verification email failed:", error);
  }
}

/**
 * Order-placed emails: confirmation summary + payment instructions
 * (legacy sent the confirmation at create-order; instructions are
 * included here so customers who leave the confirmation page still
 * know where to pay).
 */
export async function sendOrderPlacedEmails(order: OrderDetail, customer: EmailCustomer) {
  const appUrl = getAppUrl();
  const firstName = esc(firstNameOf(customer.fullName));
  const currency = order.currency;

  const confirmation = getOrderConfirmationTemplate({
    appUrl,
    firstName,
    email: customer.email,
    orderNumber: esc(order.orderNumber),
    items: order.items.map((item) => ({
      name: esc(item.productName),
      quantity: item.quantity,
      price: formatPrice(item.unitPrice * item.quantity - item.discountAmount, currency),
      size: esc(item.size),
      compression: esc(item.compressionLevel),
    })),
    subtotal: formatPrice(order.subtotal, currency),
    shipping: formatPrice(order.shippingFee, currency),
    total: formatPrice(order.total, currency),
    shippingAddress: {
      name: esc(`${order.shipping.firstName} ${order.shipping.lastName}`),
      address: esc(
        [order.shipping.addressLine1, order.shipping.addressLine2]
          .filter(Boolean)
          .join(", "),
      ),
      city: esc(order.shipping.city),
      state: esc(order.shipping.state),
      country: esc(order.shipping.country),
      postalCode: esc(order.shipping.postalCode),
    },
  });
  await deliver(customer.email, confirmation, "order confirmation");

  const instructions = getPaymentInstructionsTemplate({
    appUrl,
    firstName,
    email: customer.email,
    orderNumber: esc(order.orderNumber),
    orderId: order.id,
    paymentMethod: paymentMethodLabel(order),
    paymentLink: order.paymentUrl,
    paymentLabel: esc(order.paymentRecipient ?? paymentMethodLabel(order)),
    amount: formatPrice(order.total, currency),
    items: itemNames(order),
  });
  await deliver(customer.email, instructions, "payment instructions");
}

export async function sendPaymentReceivedEmail(order: OrderDetail, customer: EmailCustomer) {
  const appUrl = getAppUrl();
  let pointsEarned: number | undefined;
  let pointsBalance: number | undefined;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = prisma as any;
    const [userRow, earnings] = await Promise.all([
      db.user.findUnique({
        where: { id: order.userId },
        select: { loyaltyPoints: true },
      }) as Promise<{ loyaltyPoints?: unknown } | null>,
      db.loyaltyTransaction.findMany({
        where: { orderId: order.id, userId: order.userId, type: { in: ["EARN", "WELCOME_BONUS"] } },
        select: { points: true },
      }) as Promise<Array<{ points?: unknown }>>,
    ]);
    const earned = earnings.reduce((sum, row) => sum + Number(row.points ?? 0), 0);
    if (earned > 0) pointsEarned = earned;
    if (userRow) pointsBalance = Math.max(0, Math.floor(Number(userRow.loyaltyPoints ?? 0)));
  } catch {
    pointsEarned = undefined;
    pointsBalance = undefined;
  }

  const template = getPaymentReceivedTemplate({
    appUrl,
    firstName: esc(firstNameOf(customer.fullName)),
    email: customer.email,
    orderNumber: esc(order.orderNumber),
    paymentMethod: paymentMethodLabel(order),
    amount: formatPrice(order.total, order.currency),
    pointsEarned,
    pointsBalance,
    loyaltyUrl: `${appUrl}/account/loyalty`,
    items: itemNames(order),
  });
  await deliver(customer.email, template, "payment received");
}

/** Acknowledgement immediately after a customer uploads a payment proof. */
export async function sendPaymentProofReceivedEmail(
  order: { id: string; orderNumber: string },
  customer: EmailCustomer,
  fileName?: string | null,
): Promise<SendEmailResult> {
  const template = getPaymentProofReceivedTemplate({
    appUrl: getAppUrl(),
    firstName: esc(firstNameOf(customer.fullName)),
    email: customer.email,
    orderNumber: esc(order.orderNumber),
    orderId: order.id,
    fileName: fileName ? esc(fileName) : null,
  });
  return deliver(customer.email, template, "payment proof received");
}

/** Review, fit-photo, and referral prompt sent a few days after delivery. */
export async function sendPostDeliveryPromptEmail(input: {
  order: OrderDetail;
  customer: EmailCustomer;
  productName: string;
  productId: string;
  productSlug: string;
  referralCode?: string | null;
}) {
  const appUrl = getAppUrl();
  const template = getPostDeliveryPromptTemplate({
    appUrl,
    firstName: esc(firstNameOf(input.customer.fullName)),
    email: input.customer.email,
    orderNumber: esc(input.order.orderNumber),
    orderId: input.order.id,
    productName: esc(input.productName),
    reviewUrl: `${appUrl}/product/${input.productId}/${input.productSlug}#reviews`,
    referralCode: input.referralCode ? esc(input.referralCode) : null,
  });
  return deliver(input.customer.email, template, "post delivery prompt");
}

/** Dormant-customer loyalty balance reminder. Never throws. */
export async function sendLoyaltyReminderEmail(input: {
  customer: EmailCustomer;
  pointsBalance: number;
  referralCode?: string | null;
}) {
  const template = getLoyaltyReminderTemplate({
    appUrl: getAppUrl(),
    firstName: esc(firstNameOf(input.customer.fullName)),
    email: input.customer.email,
    pointsBalance: input.pointsBalance,
    pointsValueLabel: formatPrice(input.pointsBalance / 100),
    referralCode: input.referralCode ? esc(input.referralCode) : null,
  });
  return deliver(input.customer.email, template, "loyalty reminder");
}

export async function sendPaymentRejectedEmail(
  order: OrderDetail,
  customer: EmailCustomer,
  reason?: string,
) {
  const template = getPaymentRejectedTemplate({
    appUrl: getAppUrl(),
    firstName: esc(firstNameOf(customer.fullName)),
    email: customer.email,
    orderNumber: esc(order.orderNumber),
    orderId: order.id,
    paymentMethod: paymentMethodLabel(order),
    amount: formatPrice(order.total, order.currency),
    reason: reason ? esc(reason) : undefined,
    items: itemNames(order),
  });
  await deliver(customer.email, template, "payment rejected");
}

export async function sendOrderProcessingEmail(order: OrderDetail, customer: EmailCustomer) {
  const template = getOrderProcessingTemplate({
    appUrl: getAppUrl(),
    firstName: esc(firstNameOf(customer.fullName)),
    email: customer.email,
    orderNumber: esc(order.orderNumber),
    items: itemNames(order),
  });
  await deliver(customer.email, template, "order processing");
}

export async function sendOrderShippedEmail(order: OrderDetail, customer: EmailCustomer) {
  const template = getOrderShippedTemplate({
    appUrl: getAppUrl(),
    firstName: esc(firstNameOf(customer.fullName)),
    email: customer.email,
    orderNumber: esc(order.orderNumber),
    items: itemNames(order),
  });
  await deliver(customer.email, template, "order shipped");
}

export async function sendOrderDeliveredEmail(order: OrderDetail, customer: EmailCustomer) {
  const appUrl = getAppUrl();
  const firstItem = order.items[0];
  // Slug segment is corrected by the canonical product redirect; the
  // #reviews fragment is preserved by the browser across that redirect.
  const reviewUrl = firstItem
    ? `${appUrl}/product/${firstItem.productId}/product#reviews`
    : undefined;
  const template = getOrderDeliveredTemplate({
    appUrl,
    firstName: esc(firstNameOf(customer.fullName)),
    email: customer.email,
    orderNumber: esc(order.orderNumber),
    reviewUrl,
  });
  await deliver(customer.email, template, "order delivered");
}

/**
 * Payment reminder for an unpaid manual-payment order (EARLY at 6h,
 * FINAL at 20h inside the 24h reservation window). Never throws.
 */
export async function sendPaymentReminderEmail(
  order: {
    id: string;
    orderNumber: string;
    paymentMethod: string;
    createdAt: Date | string;
  },
  customer: EmailCustomer,
  stage: PaymentReminderStage,
) {
  const created =
    order.createdAt instanceof Date ? order.createdAt : new Date(order.createdAt);
  const deadline = new Date(created.getTime() + 24 * 60 * 60 * 1000);
  const deadlineLabel = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(deadline);
  const template = getPaymentReminderTemplate({
    appUrl: getAppUrl(),
    firstName: esc(firstNameOf(customer.fullName)),
    email: customer.email,
    orderNumber: esc(order.orderNumber),
    orderId: order.id,
    stage,
    deadlineLabel,
    paymentMethodLabel: order.paymentMethod === "PAYPAL" ? "PayPal" : "Cash App",
  });
  await deliver(customer.email, template, "payment reminder");
}

export async function sendOrderCancelledEmail(
  order: Pick<OrderDetail, "orderNumber">,
  customer: EmailCustomer,
  reason?: string,
) {
  const template = getOrderCancelledTemplate({
    appUrl: getAppUrl(),
    firstName: esc(firstNameOf(customer.fullName)),
    email: customer.email,
    orderNumber: esc(order.orderNumber),
    reason: reason ? esc(reason) : undefined,
  });
  await deliver(customer.email, template, "order cancelled");
}

export async function sendShippingUpdateEmail(
  order: OrderDetail,
  customer: EmailCustomer,
  shipment: { carrier: string; trackingNumber: string; estimatedDelivery?: string | null },
) {
  const template = getShippingUpdateTemplate({
    appUrl: getAppUrl(),
    firstName: esc(firstNameOf(customer.fullName)),
    email: customer.email,
    orderNumber: esc(order.orderNumber),
    carrier: esc(shipment.carrier),
    trackingNumber: esc(shipment.trackingNumber),
    estimatedDelivery: shipment.estimatedDelivery ? esc(shipment.estimatedDelivery) : "",
    items: itemNames(order),
  });
  await deliver(customer.email, template, "shipping update");
}

/**
 * Back-in-stock alert for one waitlist signup. Never throws. Caller
 * passes already-escaped values where the template inserts them raw.
 */
export async function sendBackInStockEmail(input: {
  email: string;
  productId: string;
  productSlug: string;
  productName: string;
  variantLabel?: string | null;
}) {
  const appUrl = getAppUrl();
  const template = getBackInStockTemplate({
    appUrl,
    email: input.email,
    productName: esc(input.productName),
    productUrl: `${appUrl}/product/${input.productId}/${input.productSlug}`,
    variantLabel: input.variantLabel ? esc(input.variantLabel) : null,
  });
  await deliver(input.email, template, "back in stock");
}

/**
 * Abandoned-cart reminder with the saved items listed. Never throws;
 * labels are pre-formatted by the caller (see cart reminders sweep).
 */
export async function sendCartReminderEmail(
  customer: EmailCustomer,
  items: CartReminderItem[],
  subtotalLabel: string,
) {
  const appUrl = getAppUrl();
  const template = getCartReminderTemplate({
    appUrl,
    firstName: esc(firstNameOf(customer.fullName)),
    email: customer.email,
    cartUrl: `${appUrl}/cart`,
    items: items.map((item) => ({
      name: esc(item.name),
      variantLabel: esc(item.variantLabel),
      quantity: item.quantity,
      lineLabel: esc(item.lineLabel),
    })),
    subtotalLabel: esc(subtotalLabel),
  });
  await deliver(customer.email, template, "cart reminder");
}
