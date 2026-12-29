export interface PaymentProofReceivedData {
  appUrl: string;
  firstName: string;
  email: string;
  orderNumber: string;
  orderId: string;
  fileName?: string | null;
}

export const getPaymentProofReceivedTemplate = (data: PaymentProofReceivedData) => {
  const { firstName, orderNumber, orderId, fileName } = data;
  const orderUrl = `${data.appUrl}/orders/${orderId}`;

  return {
    subject: `We received your payment proof for ${orderNumber}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Payment proof received - Lily Waist Line</title>
      <style>body{font-family:'Montserrat',sans-serif;line-height:1.6;color:#000;background:#fff;margin:0;padding:20px}.container{max-width:600px;margin:0 auto;background:#fff;border:1px solid #e5e5e5}.header{background:#000;color:#fff;padding:30px;text-align:center}.logo{font-family:'Bodoni Moda',serif;font-size:24px;font-weight:600;letter-spacing:2px;margin-bottom:10px}.content{padding:40px 30px}.title{font-family:'Bodoni Moda',serif;font-size:28px;font-weight:600;margin:0 0 20px;color:#000}.badge{display:inline-block;background:#d4af37;color:#fff;padding:8px 20px;font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;margin-bottom:24px}.text{font-size:14px;color:#333;margin-bottom:16px;line-height:1.8}.cta{display:inline-block;background:#d4af37;color:#fff!important;padding:14px 32px;font-size:13px;font-weight:600;letter-spacing:1px;text-transform:uppercase;text-decoration:none;margin:20px 0}.footer{border-top:1px solid #e5e5e5;padding:20px 30px;text-align:center;font-size:12px;color:#999}</style></head>
      <body>
        <div class="container">
          <div class="header"><div class="logo">LILY WAIST LINE</div><div style="font-size:12px;opacity:0.8;letter-spacing:1px">Waist Trainers &amp; Sculptwear</div></div>
          <div class="content">
            <h1 class="title">Proof received</h1>
            <div class="badge">Under review</div>
            <p class="text">Dear ${firstName},</p>
            <p class="text">Thank you. We received your payment proof for order <strong>${orderNumber}</strong>${fileName ? ` (${fileName})` : ""}.</p>
            <p class="text">Our team will verify it and email you as soon as the payment is confirmed. We aim to complete verification within one business day. There is no need to upload the same proof again unless we contact you.</p>
            <p><a href="${orderUrl}" class="cta">Track your order</a></p>
            <p class="text">If you uploaded the wrong image, you can add another proof from your order page while the order is still pending.</p>
          </div>
          <div class="footer"><p>Lily Waist Line · Luxury Sculptwear</p></div>
        </div>
      </body>
      </html>`,
    text: `Proof received\n\nDear ${firstName},\n\nThank you. We received your payment proof for order ${orderNumber}${fileName ? ` (${fileName})` : ""}.\n\nOur team will verify it and email you as soon as the payment is confirmed. We aim to complete verification within one business day. There is no need to upload the same proof again unless we contact you.\n\nTrack your order: ${orderUrl}\n\nLily Waist Line`,
  };
};
