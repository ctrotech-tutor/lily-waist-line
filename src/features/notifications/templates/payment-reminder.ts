export type PaymentReminderStage = "EARLY" | "FINAL";

export interface PaymentReminderData {
  appUrl: string;
  firstName: string;
  email: string;
  orderNumber: string;
  orderId: string;
  stage: PaymentReminderStage;
  /** Human-readable payment deadline, formatted by the caller. */
  deadlineLabel: string;
  paymentMethodLabel: string;
}

export const getPaymentReminderTemplate = (data: PaymentReminderData) => {
  const { appUrl, firstName, orderNumber, orderId, stage, deadlineLabel, paymentMethodLabel } =
    data;
  const orderUrl = `${appUrl}/orders/${orderId}`;
  const isFinal = stage === "FINAL";

  const subject = isFinal
    ? `Final reminder: payment needed for order ${orderNumber}`
    : `Payment reminder for order ${orderNumber}`;

  const heading = isFinal
    ? "Your reserved items expire soon"
    : "Your payment is still pending";
  const badge = isFinal ? "Final Reminder" : "Payment Pending";
  const intro = isFinal
    ? `Your order <strong>${orderNumber}</strong> is still waiting for payment, and the reserved stock will be released when the window closes. Pay by <strong>${deadlineLabel}</strong> to keep your items.`
    : `Thanks for your order <strong>${orderNumber}</strong>. Your items are reserved while you pay, and the easiest next step takes a minute.`;

  return {
    subject,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Payment Reminder - Lily Waist Line</title>
      <style>body{font-family:'Montserrat',sans-serif;line-height:1.6;color:#000;background:#fff;margin:0;padding:20px}.container{max-width:600px;margin:0 auto;background:#fff;border:1px solid #e5e5e5}.header{background:#000;color:#fff;padding:30px;text-align:center}.logo{font-family:'Bodoni Moda',serif;font-size:24px;font-weight:600;letter-spacing:2px;margin-bottom:10px}.content{padding:40px 30px}.title{font-family:'Bodoni Moda',serif;font-size:28px;font-weight:600;margin:0 0 20px;color:#000}.badge{display:inline-block;background:#d4af37;color:#fff;padding:8px 20px;font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;margin-bottom:24px}.text{font-size:14px;color:#333;margin-bottom:16px;line-height:1.8}.steps{font-size:14px;color:#333;line-height:1.8;margin:0 0 16px;padding-left:20px}.cta{display:inline-block;background:#d4af37;color:#fff!important;padding:14px 32px;font-size:13px;font-weight:600;letter-spacing:1px;text-transform:uppercase;text-decoration:none;margin:20px 0}.footer{border-top:1px solid #e5e5e5;padding:20px 30px;text-align:center;font-size:12px;color:#999}</style></head>
      <body>
        <div class="container">
          <div class="header"><div class="logo">LILY WAIST LINE</div><div style="font-size:12px;opacity:0.8;letter-spacing:1px">Waist Trainers & Sculptwear</div></div>
          <div class="content">
            <h1 class="title">${heading}</h1>
            <div class="badge">${badge}</div>
            <p class="text">Dear ${firstName},</p>
            <p class="text">${intro}</p>
            <ol class="steps">
              <li>Pay ${paymentMethodLabel} using the destination and exact amount shown on your order page. Your payment window ends <strong>${deadlineLabel}</strong>.</li>
              <li>Upload a clear screenshot of your completed payment on the order page.</li>
              <li>We verify most payments within one business day, then your order moves into processing and ships with tracking.</li>
            </ol>
            <p><a href="${orderUrl}" class="cta">Go to my order</a></p>
            <p class="text">Already paid and uploaded your proof? You can ignore this reminder. Still deciding? Your reserved items stay held until ${deadlineLabel}, then they return to the shop.</p>
            <p class="text" style="color:#d4af37;font-weight:600">Questions about paying? Reply to this email and a human will help.</p>
          </div>
          <div class="footer"><p>Lily Waist Line · Luxury Sculptwear</p></div>
        </div>
      </body>
      </html>`,
    text: `Payment Reminder - ${orderNumber}\n\nDear ${firstName},\n\n${isFinal ? `Your order ${orderNumber} is still waiting for payment, and the reserved stock will be released when the window closes. Pay by ${deadlineLabel} to keep your items.` : `Thanks for your order ${orderNumber}. Your items are reserved while you pay, and the easiest next step takes a minute.`}\n\nHow it works:\n1. Pay ${paymentMethodLabel} using the destination and exact amount on your order page. Your payment window ends ${deadlineLabel}.\n2. Upload a clear screenshot of your completed payment on the order page.\n3. We verify most payments within one business day, then your order moves into processing and ships with tracking.\n\nGo to your order: ${orderUrl}\n\nAlready paid and uploaded your proof? You can ignore this reminder.\n\nLily Waist Line`,
  };
};
