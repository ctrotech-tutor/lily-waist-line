export interface PostDeliveryPromptData {
  appUrl: string;
  firstName: string;
  email: string;
  orderNumber: string;
  orderId: string;
  productName: string;
  reviewUrl: string;
  referralCode?: string | null;
}

export const getPostDeliveryPromptTemplate = (data: PostDeliveryPromptData) => {
  const { firstName, orderNumber, orderId, productName, reviewUrl, referralCode } = data;
  const orderUrl = `${data.appUrl}/orders/${orderId}`;
  const loyaltyUrl = `${data.appUrl}/account/loyalty`;
  const referralLine = referralCode
    ? `You can also invite a friend from your loyalty page. Your code is ${referralCode}; when they complete a first paid order, you both earn bonus points.`
    : "You can invite a friend from your loyalty page and earn bonus points when they complete a first paid order.";

  return {
    subject: `How is your ${productName} fitting?`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>How is your fitting - Lily Waist Line</title>
      <style>body{font-family:'Montserrat',sans-serif;line-height:1.6;color:#000;background:#fff;margin:0;padding:20px}.container{max-width:600px;margin:0 auto;background:#fff;border:1px solid #e5e5e5}.header{background:#000;color:#fff;padding:30px;text-align:center}.logo{font-family:'Bodoni Moda',serif;font-size:24px;font-weight:600;letter-spacing:2px;margin-bottom:10px}.content{padding:40px 30px}.title{font-family:'Bodoni Moda',serif;font-size:28px;font-weight:600;margin:0 0 20px;color:#000}.badge{display:inline-block;background:#d4af37;color:#fff;padding:8px 20px;font-size:12px;font-weight:600;letter-spacing:1px;text-transform:uppercase;margin-bottom:24px}.text{font-size:14px;color:#333;margin-bottom:16px;line-height:1.8}.cta{display:inline-block;background:#d4af37;color:#fff!important;padding:14px 32px;font-size:13px;font-weight:600;letter-spacing:1px;text-transform:uppercase;text-decoration:none;margin:20px 0}.secondary{display:inline-block;margin:0 12px 20px 0;color:#8a6d1b;font-weight:600;text-decoration:none}.footer{border-top:1px solid #e5e5e5;padding:20px 30px;text-align:center;font-size:12px;color:#999}</style></head>
      <body>
        <div class="container">
          <div class="header"><div class="logo">LILY WAIST LINE</div><div style="font-size:12px;opacity:0.8;letter-spacing:1px">Waist Trainers &amp; Sculptwear</div></div>
          <div class="content">
            <h1 class="title">How is the fit?</h1>
            <div class="badge">Delivered recently</div>
            <p class="text">Dear ${firstName},</p>
            <p class="text">Your <strong>${productName}</strong> from order <strong>${orderNumber}</strong> has had a few days to settle in. We would love to hear how the size, compression, and comfort feel.</p>
            <p class="text">A short review helps the next customer choose with confidence. If you are comfortable sharing it, your delivered order page also accepts a fit photo for our customer gallery.</p>
            <p><a href="${reviewUrl}" class="cta">Share your review</a><a class="secondary" href="${orderUrl}">Add a fit photo</a></p>
            <p class="text">${referralLine}</p>
            <p><a class="secondary" href="${loyaltyUrl}">View loyalty and referrals</a></p>
            <p class="text">Need a different size? Reply and tell us how this one feels. We would much rather help you get the fit right.</p>
          </div>
          <div class="footer"><p>Lily Waist Line · Luxury Sculptwear</p></div>
        </div>
      </body>
      </html>`,
    text: `How is your ${productName} fitting?\n\nDear ${firstName},\n\nYour ${productName} from order ${orderNumber} has had a few days to settle in. We would love to hear how the size, compression, and comfort feel.\n\nShare your review: ${reviewUrl}\nAdd a fit photo from your order page: ${orderUrl}\n\n${referralLine}\n\nView loyalty and referrals: ${loyaltyUrl}\n\nNeed a different size? Reply and tell us how this one feels.\n\nLily Waist Line`,
  };
};
