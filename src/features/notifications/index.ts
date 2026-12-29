/**
 * Notifications feature: legacy email templates (pure renderers in
 * ./templates) + never-throw send triggers wired into checkout,
 * orders/admin, inventory expiry, and auth flows.
 */
export { escapeHtml, firstNameOf, deviceFromUserAgent } from "./escape";
export {
  sendWelcomeEmail,
  sendLoginAlertEmail,
  sendPasswordResetSuccessEmail,
  sendCustomPasswordResetEmail,
  sendCustomVerificationEmail,
  sendOrderPlacedEmails,
  sendPaymentReceivedEmail,
  sendPaymentRejectedEmail,
  sendOrderProcessingEmail,
  sendOrderShippedEmail,
  sendOrderDeliveredEmail,
  sendOrderCancelledEmail,
  sendShippingUpdateEmail,
  type EmailCustomer,
} from "./triggers";
export * from "./templates";
